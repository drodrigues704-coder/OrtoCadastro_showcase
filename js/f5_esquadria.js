/* f5: esquadria de coordenadas PT-TM06, cruzes da quadrícula e leitura sob o cursor. */
import { PT_TM06, TINTA } from "./f1_config.js";
import { num, el } from "./f3_formatos.js";

const conversor = proj4("EPSG:4326", PT_TM06);
const paraTm = ({ lat, lng }) => conversor.forward([lng, lat]);
const PASSOS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const DISTANCIA_MINIMA_PX = 96;

/** Valores redondos entre a e b, com a posição em píxeis ao longo do lado. */
function marcas(a, b, pixeis) {
  const passo = PASSOS.find((p) => p * pixeis / Math.abs(b - a) >= DISTANCIA_MINIMA_PX) ?? 10000;
  const lista = [];
  for (let v = Math.ceil(Math.min(a, b) / passo) * passo; v <= Math.max(a, b); v += passo) {
    lista.push([v, (v - a) / (b - a) * pixeis]);
  }
  return lista;
}

export function criarEsquadria(mapa) {
  const ladoE = document.getElementById("coord-e"), ladoN = document.getElementById("coord-n");
  const leitura = document.getElementById("leitura");
  // Painel próprio: acima dos polígonos (400), abaixo dos marcadores (600) e dos pop-ups (700)
  const painel = mapa.createPane("quadricula");
  painel.style.zIndex = 450;
  const tela = el("canvas", { class: "leaflet-zoom-hide", "aria-hidden": "true" });
  painel.append(tela);

  function desenhar() {
    const { x: w, y: h } = mapa.getSize();
    // O bairro está no meridiano central do PT-TM06: a convergência é nula na prática
    // e a quadrícula fica paralela ao ecrã.
    const [e0, n0] = paraTm(mapa.containerPointToLatLng([0, 0]));
    const [e1, n1] = paraTm(mapa.containerPointToLatLng([w, h]));
    const emE = marcas(e0, e1, w), emN = marcas(n0, n1, h);
    ladoE.replaceChildren(...emE.map(([v, p]) => el("span", { style: `left:${p}px` }, num(v))));
    ladoN.replaceChildren(...emN.map(([v, p]) => el("span", { style: `top:${p}px` }, num(v))));

    const dpr = window.devicePixelRatio || 1;
    tela.width = w * dpr;
    tela.height = h * dpr;
    tela.style.width = `${w}px`;
    tela.style.height = `${h}px`;
    L.DomUtil.setPosition(tela, mapa.containerPointToLayerPoint([0, 0]));
    const g = tela.getContext("2d");
    g.scale(dpr, dpr);
    for (const [cor, largura] of [[TINTA, 3], ["#fff", 1.2]]) {
      g.strokeStyle = cor;
      g.lineWidth = largura;
      g.beginPath();
      for (const [, x] of emE) {
        for (const [, y] of emN) {
          g.moveTo(x - 6, y); g.lineTo(x + 6, y);
          g.moveTo(x, y - 6); g.lineTo(x, y + 6);
        }
      }
      g.stroke();
    }
  }

  function ler(posicao) {
    const [e, n] = paraTm(posicao);
    leitura.textContent = `E ${num(e, 1)}   N ${num(n, 1)}   PT-TM06`;
  }

  mapa.on("move zoomend resize", desenhar);
  mapa.on("mousemove", (ev) => ler(ev.latlng));
  mapa.on("moveend", () => ler(mapa.getCenter()));
  desenhar();
  ler(mapa.getCenter());
}
