/* f7: painel lateral. Todos os números vêm do catálogo ou dos GeoJSON. */
import { DADOS } from "./f1_config.js";
import { el, num, comSinal, data, tabela } from "./f3_formatos.js";
import { corUso, simboloGcp } from "./f4_mapa.js";

const $ = (id) => document.getElementById(id);
const m2 = (v) => `${num(v, 1)} m²`;

export function controlos(catalogo, bases, estado, { aoMudarCamada, aoMudarBase }) {
  for (const c of catalogo.camadas) {
    const caixa = el("input", { type: "checkbox", name: c.id });
    caixa.checked = estado.camadas.includes(c.id);
    caixa.addEventListener("change", () => aoMudarCamada(c.id, caixa.checked));
    $("camadas").append(el("label", {}, caixa, c.titulo, c.n > 1 ? el("span", { class: "conta" }, num(c.n)) : null));
    if (c.id === "gcp") {
      const legenda = el("p", { class: "legenda-gcp" });
      legenda.innerHTML = `<span>${simboloGcp(true)}erro Z positivo</span><span>${simboloGcp(false)}negativo</span>`;   // só constantes
      $("camadas").append(legenda);
    }
  }
  const opcoes = [...Object.entries(bases).map(([id, b]) => [id, b.titulo]), ["nenhuma", "Sem mapa de base"]];
  for (const [id, titulo] of opcoes) {
    const opcao = el("input", { type: "radio", name: "base", value: id });
    opcao.checked = estado.base === id;
    opcao.addEventListener("change", () => aoMudarBase(id));
    $("bases").append(el("label", {}, opcao, titulo));
  }
}

export function estatisticas(catalogo) {
  $("em-curso").hidden = catalogo.digitalizacao_concluida;
  const { predios: p, edificios: e, logradouro: l, ocupacoes: o } = catalogo.estatisticas;
  $("estatisticas").append(
    tabela({
      legenda: "Prédios",
      linhas: [
        ["Número de prédios", num(p.n)], ["Área total", m2(p.area_total_m2)], ["Área mediana", m2(p.area_mediana_m2)],
        ["Área média", m2(p.area_media_m2)], ["Menor e maior", `${num(p.area_min_m2, 1)} a ${m2(p.area_max_m2)}`],
        ["Logradouro total", m2(l.area_total_m2)], ["Logradouro médio", m2(l.area_media_m2)],
      ],
    }),
    tabela({
      legenda: "Edifícios por uso",
      colunas: ["Uso", "N.º", "Área (m²)", "Média (m²)"],
      linhas: e.por_uso.map((u) => [[el("span", { class: "cor", style: `background:${corUso(u.uso)}` }), u.uso],
        num(u.n), num(u.area_m2, 1), num(u.area_media_m2, 1)]),
      total: ["Total", num(e.n), num(e.area_total_m2, 1), num(e.area_media_m2, 1)],
    }));
  if (o) {
    $("estatisticas").append(tabela({
      legenda: "Ocupações por uso", colunas: ["Uso", "N.º", "Área (m²)"],
      linhas: o.por_uso.map((u) => [u.uso, num(u.n), num(u.area_m2, 1)]),
      total: ["Total", num(o.n), num(o.area_total_m2, 1)],
    }));
  }
}

export function validacao(catalogo) {
  const v = catalogo.netcp;
  if (!v) return;
  const lista = new Intl.ListFormat("pt-PT");
  $("netcp").append(tabela({
    colunas: ["Código", "Regra", "Resultado"],
    linhas: v.regras.map((r) => [r.codigo, r.regra,
      r.cumpre ? "Cumpre" : `Não cumpre: ${num(r.n)} ${r.n === 1 ? "caso" : "casos"}, em ${lista.format(r.predios)}`]),
  }));
  const t = v.tolerancias;
  const falham = v.regras.filter((r) => !r.cumpre).length;
  $("texto-netcp").textContent = `Cumprem-se ${num(v.regras.length - falham)} das ${num(v.regras.length)} regras verificadas. `
    + (falham ? "Os casos em falta ficam para corrigir no ArcGIS Pro. " : "")
    + "As outras regras precisam de dados que este exercício não tem, como a Carta Cadastral, a camada de estremas ou as tabelas de titulares. "
    + "As tolerâncias são fixadas pela DGT, fora da norma. "
    + `Usei ${num(t.vertice_m * 1000)} mm para vértices coincidentes, ${num(t.estrema_m * 100)} cm para a estrema comum `
    + `e ${num(t.lacuna_m2 * 1e4)} cm² para as lacunas. Uma fresta aberta conta como lacuna quando tem menos de ${num(t.fresta_m * 100)} cm de largura.`;
}

export function metodo(catalogo, gcp) {
  const v = catalogo.levantamento;
  const { controlo: c, verificacao: k, confronto: a } = catalogo.precisao;
  const grupos = new Map();
  for (const x of catalogo.limites_incertos ?? []) grupos.set(x.onde, [...(grupos.get(x.onde) ?? []), x]);
  if (grupos.size) {
    const lista = new Intl.ListFormat("pt-PT");
    $("limites-incertos").textContent = "Limites incertos: "
      + [...grupos].map(([onde, xs]) => `${lista.format(xs.map((x) => x.id_predio))} na ${onde}.`).join(" ");
    $("limites-incertos").hidden = false;
  }
  const ficha = [
    ["Voo", data(v.data)], ...(v.data_digitalizacao ? [["Última edição da digitalização", data(v.data_digitalizacao)]] : []),
    ["Drone", v.drone], ["Fotos", `${num(v.voo.n_fotos)}, gimbal a −90º`],
    ["Altura de voo", `${num(v.voo.altura_m, 1)} m`], ["GSD", `${num(v.voo.gsd_mm, 1)} mm`],
    ["Área coberta", `${num(v.voo.area_ha, 2)} ha`], ["GCP", `${v.gcp_terreno.n}, ${v.recetor} em RTK`],
    ["Processamento", v.software], ["Autocalibração", v.ajuste.parametros.replaceAll("-", "–")],
    ["Nuvem densa", `${num(v.nuvem.pontos / 1e6)} milhões de pontos`], ["DEM", `${num(v.dem.resolucao_cm, 2)} cm`],
    ["Ortomosaico", `${num(v.ortomosaico.resolucao_cm)} cm`],
  ];
  for (const [t, d] of ficha) $("voo").append(el("dt", {}, t), el("dd", {}, d));

  $("precisao").append(tabela({
    colunas: ["RMSE (cm)", "E", "N", "Z"],
    linhas: [
      [`Ajuste final, ${c.n} GCP de controlo`, num(c.e_cm, 1), num(c.n_cm, 1), num(c.z_cm, 1)],
      [`Teste independente, ${k.n} check points`, num(k.e_cm, 1), num(k.n_cm, 1), num(k.z_cm, 1)],
    ],
  }));
  $("texto-precisao").textContent = `O teste independente é o que mede a qualidade do levantamento. Os pontos ${new Intl.ListFormat("pt-PT").format(k.pontos)} `
    + "ficaram fora do ajuste e serviram só para verificar. No ajuste final voltaram a entrar como controlo, "
    + `com erro total de ${num(c.total_cm, 1)} cm e de ${num(c.px, 1)} px nas imagens.`;

  $("erros-gcp").append(tabela({
    colunas: ["Erro (cm)", "E", "N", "Z", "Total"],
    linhas: gcp.features.map(({ properties: g }) =>
      [g.nome, comSinal(g.erro_e_cm), comSinal(g.erro_n_cm), comSinal(g.erro_z_cm), num(g.erro_total_cm, 1)]),
  }));
  $("texto-z").textContent = "O erro em Z não é aleatório. Nos quatro pontos do centro do bairro é positivo. Na periferia é quase sempre negativo. "
    + "É o padrão que um voo só com fotos verticais costuma deixar, com a superfície ligeiramente abaulada. "
    + "Falta confirmar com fotos oblíquas. As áreas são planimétricas e não dependem deste erro.";
  const base = `Os GCP foram medidos com uma base RTK local, a ${num(v.gcp_terreno.distancia_max_base_m)} m no máximo. `
    + `As coordenadas da base vieram da ReNEP, a rede de estações permanentes da DGT. Os ${num(v.gcp_terreno.rms_e_cm[1], 1)} cm por eixo são relativos à base. `;
  if (!a) {
    $("texto-absoluta").textContent = base + "A verificação com dados externos ainda não foi feita.";
    return;
  }
  $("texto-absoluta").textContent = base
    + `Para verificar a posição usei o LiDAR da DGT de ${a.lidar.ano}. Desloquei os contornos de ${num(a.lidar.n_edificios)} edifícios sobre os pontos de telhado e de solo. A melhor deslocação fica a menos de ${num(a.lidar.desvio_max_m * 100)} cm, com 95 % de confiança. `
    + `As cotas dos GCP ficam, em mediana, a ${num(Math.abs(a.lidar.cota_mediana_cm))} cm do terreno LiDAR. `
    + "Esta verificação exclui um erro de base da ordem do metro, mas não comprova os centímetros.";
  $("bloco-bases").hidden = false;
  $("desvio-bases").append(tabela({
    colunas: ["Mapa de base", "Distância", "Lado"],
    linhas: a.bases.map((b) => [`${b.nome}, ${b.amostra}`, `${num(b.distancia_m, 1)} m`, b.lado]),
  }));
  $("texto-bases").textContent = "Cada seta liga o ortomosaico, no centro, à posição das mesmas marcas no mapa de base. "
    + "Um erro no levantamento desviava as três bases para o mesmo lado. Aqui cada uma está desviada para um lado diferente. "
    + "A maior diferença é a da ortofoto de 2021. No OpenStreetMap a largura das ruas é a do símbolo e não a real.";
  // SVG gerado pelo pipeline: entra no DOM para as dicas de cada seta e ponto funcionarem
  fetch(DADOS + a.esquema).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((svg) => { $("esquema-bases").innerHTML = svg; })
    .catch(() => { $("esquema-bases").textContent = "Não foi possível carregar o esquema. A tabela tem os mesmos valores."; });
}

/** Folha do telemóvel. No computador a classe não tem efeito. */
function folha(aberta) {
  $("painel").classList.toggle("aberto", aberta);
  $("puxador").setAttribute("aria-expanded", aberta);
  document.querySelector(".puxador-texto").textContent = aberta ? "Fechar painel" : "Abrir painel";
}

export function separadores(inicial, aoMudar) {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function abrir(t) {
    for (const x of tabs) {
      x.setAttribute("aria-selected", x === t);
      x.tabIndex = x === t ? 0 : -1;
      $(x.getAttribute("aria-controls")).hidden = x !== t;
    }
    $("conteudo").scrollTop = 0;
  }
  for (const [i, t] of tabs.entries()) {
    const ativar = (x) => { abrir(x); aoMudar(x.id.replace("tab-", "")); };
    t.addEventListener("click", () => { ativar(t); folha(true); });
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const outro = tabs[(i + 1) % tabs.length];
      ativar(outro);
      outro.focus();
    });
  }
  abrir($(`tab-${inicial}`));
  $("puxador").addEventListener("click", () => folha(!$("painel").classList.contains("aberto")));
}
