/* f9: arranque. */
import { carregar } from "./f2_dados.js";
import { criarMapa, mostrar, mudarBase } from "./f4_mapa.js";
import { criarEsquadria } from "./f5_esquadria.js";
import { criarComparador } from "./f6_comparador.js";
import * as paineis from "./f7_paineis.js";
import * as estadoUrl from "./f8_estado.js";

const aviso = document.getElementById("aviso");
let temporizador;
function avisar(texto, segundos = 8) {
  clearTimeout(temporizador);
  aviso.textContent = texto;
  if (segundos) temporizador = setTimeout(() => { aviso.textContent = ""; }, segundos * 1000);
}

async function iniciar() {
  const { catalogo, geojson } = await carregar();
  const m = criarMapa(catalogo, geojson, avisar);
  const estado = estadoUrl.ler(catalogo, m.bases);
  const guardar = () => estadoUrl.escrever(estado, m.mapa);

  if (estado.vista) m.mapa.setView(estado.vista.centro, estado.vista.zoom);
  mudarBase(m, estado.base);
  for (const id of estado.camadas) mostrar(m, id, true);

  paineis.controlos(catalogo, m.bases, estado, {
    aoMudarCamada: (id, ligada) => {
      mostrar(m, id, ligada);
      estado.camadas = catalogo.camadas.map((c) => c.id)
        .filter((i) => (i === id ? ligada : estado.camadas.includes(i)));
      guardar();
    },
    aoMudarBase: (id) => {
      mudarBase(m, id);
      estado.base = id;
      guardar();
    },
  });
  paineis.estatisticas(catalogo);
  paineis.metodo(catalogo, geojson.gcp);
  paineis.validacao(catalogo);
  paineis.separadores(estado.sec, (s) => { estado.sec = s; guardar(); });

  criarEsquadria(m.mapa);
  criarComparador(m.mapa, () => {
    // Comparar só faz sentido com o ortomosaico e uma base ligados.
    const orto = document.querySelector('[name="ortomosaico"]');
    if (!orto.checked) orto.click();
    if (estado.base === "nenhuma") document.querySelector('[name="base"]').click();
  });
  m.mapa.on("moveend", guardar);
  aviso.textContent = "";
}

iniciar().catch((erro) => {
  console.error(erro);
  avisar("Não foi possível carregar os dados. Verifica a ligação e recarrega a página.", 0);
});
