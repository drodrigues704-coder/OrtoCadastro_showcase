/* f4: mapa, mapas de base e camadas. */
import { DADOS, ZOOM_MAXIMO, ZOOM_ROTULOS, CORES_USO, COR_OUTRO_USO, TINTA, COR_Z } from "./f1_config.js";
import { el, valor, comSinal } from "./f3_formatos.js";

export const corUso = (uso) => CORES_USO[uso] ?? COR_OUTRO_USO;

/** Triângulo para cima (erro Z positivo) ou para baixo (negativo). */
export function simboloGcp(acima) {
  const d = acima ? "M12 3 22 21H2z" : "M12 21 2 3h20z";
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="${acima ? COR_Z.acima : COR_Z.abaixo}" stroke="#fff" stroke-width="2"/></svg>`;
}

function popup(titulo, campos, p) {
  const lista = el("dl", { class: "ficha" });
  for (const c of campos) {
    if (c.opcional && (p[c.nome] ?? "") === "") continue;
    lista.append(el("dt", {}, c.rotulo), el("dd", {}, valor(p[c.nome], c)));
  }
  return el("div", {}, el("h2", {}, titulo), lista);
}

// Título do pop-up e campos que ele já mostra
const POPUP = {
  predios: { titulo: (p) => `Prédio ${p.id_predio}`, usados: ["id_predio"] },
  edificios: { titulo: (p) => `${p.uso}, ${p.id_predio}`, usados: ["uso", "id_predio"] },
  ocupacoes: { titulo: (p) => `Ocupação: ${p.uso}`, usados: ["uso"] },
  gcp: { titulo: (p) => p.nome, usados: ["nome"] },
  camaras: { titulo: (p) => `Foto ${p.n}`, usados: ["n"] },
};

function rotular(camada, texto, opcoes) {
  const t = document.createElement("span");
  t.textContent = texto;
  camada.bindTooltip(t, { permanent: true, className: "rotulo", ...opcoes });
}

const CONSTRUTORES = {
  area_recorte: (d) => L.geoJSON(d, { interactive: false, style: { color: TINTA, weight: 2, dashArray: "8 5", fill: false } }),
  predios: (d, ligar) => {
    const contorno = L.geoJSON(d, { interactive: false, style: { color: TINTA, weight: 5, opacity: .8, fill: false } });
    const linha = L.geoJSON(d, {
      style: { color: "#fff", weight: 2, fillColor: "#fff", fillOpacity: .06 },
      onEachFeature: (f, l) => {
        ligar(f, l);
        rotular(l, f.properties.id_predio, { direction: "center" });
        l.on("popupopen", () => l.setStyle({ weight: 5 })).on("popupclose", () => l.setStyle({ weight: 2 }));
      },
    });
    return L.featureGroup([contorno, linha]);
  },
  edificios: (d, ligar) => L.geoJSON(d, {
    style: (f) => ({ color: corUso(f.properties.uso), weight: 2, fillColor: corUso(f.properties.uso), fillOpacity: .42 }),
    onEachFeature: ligar,
  }),
  ocupacoes: (d, ligar) => L.geoJSON(d, {
    style: { color: "#ff5a36", weight: 2.5, dashArray: "5 4", fillColor: "#ff5a36", fillOpacity: .2 }, onEachFeature: ligar,
  }),
  gcp: (d, ligar) => L.geoJSON(d, {
    pointToLayer: (f, pos) => L.marker(pos, {
      alt: f.properties.nome, title: f.properties.nome,
      icon: L.divIcon({ className: "gcp", iconSize: [22, 22], html: simboloGcp(f.properties.erro_z_cm > 0) }),
    }),
    onEachFeature: (f, l) => {
      ligar(f, l);
      rotular(l, `${f.properties.nome}  ${comSinal(f.properties.erro_z_cm)} cm`, { direction: "right", offset: [12, 0] });
    },
  }),
  camaras: (d, ligar) => L.geoJSON(d, {
    pointToLayer: (f, pos) => L.circleMarker(pos, { pane: "pontos", radius: 4, color: TINTA, weight: 1.5, fillColor: "#fff", fillOpacity: 1 }),
    onEachFeature: ligar,
  }),
};

export function criarMapa(catalogo, geojson, avisar) {
  const mapa = L.map("mapa", { minZoom: 14, maxZoom: ZOOM_MAXIMO, zoomSnap: .5, zoomControl: false, attributionControl: false });
  L.control.zoom({ position: "topleft", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(mapa);
  L.control.attribution({ prefix: false }).addTo(mapa);
  mapa.createPane("orto").style.zIndex = 250;
  mapa.createPane("pontos").style.zIndex = 420;
  mapa.fitBounds(catalogo.extensao);

  const bases = {
    ...Object.fromEntries(catalogo.comparacao.ortofotos.map((o) => [`dgt${o.ano}`, {
      titulo: `Ortofoto da DGT, ${o.ano}`,
      camada: L.tileLayer.wms(o.wms, { layers: o.camada, format: "image/jpeg", maxZoom: ZOOM_MAXIMO, attribution: o.atribuicao }),
    }])),
    osm: {
      titulo: "OpenStreetMap",
      camada: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: ZOOM_MAXIMO, maxNativeZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }),
    },
  };
  for (const b of Object.values(bases)) {
    b.camada.on("loading", () => { b.falhas = 0; });
    b.camada.on("tileerror", () => {
      b.falhas += 1;
      if (b.falhas === 3) avisar(`O serviço "${b.titulo}" não está a responder. O ortomosaico e o cadastro continuam disponíveis.`);
    });
  }

  const camadas = {};
  for (const c of catalogo.camadas) {
    if (c.tipo === "tiles") {
      camadas[c.id] = L.tileLayer(DADOS + c.caminho, {
        pane: "orto", minNativeZoom: c.zoom_min, maxNativeZoom: c.zoom_max, maxZoom: ZOOM_MAXIMO, bounds: c.limites,
        attribution: "Ortomosaico: Daniel Rodrigues, 2026",
      });
      continue;
    }
    const def = POPUP[c.id];
    const campos = c.campos.filter((k) => !def?.usados.includes(k.nome));
    const ligar = (f, l) => l.bindPopup(() => popup(def.titulo(f.properties), campos, f.properties), { maxWidth: 320 });
    camadas[c.id] = CONSTRUTORES[c.id](geojson[c.id], ligar);
  }

  const rotulos = () => mapa.getContainer().classList.toggle("longe", mapa.getZoom() < ZOOM_ROTULOS);
  mapa.on("zoomend", rotulos);
  rotulos();
  return { mapa, bases, camadas };
}

/** Liga ou desliga uma camada, mantendo os edifícios por cima dos prédios. */
export function mostrar(m, id, ligada) {
  if (ligada) m.camadas[id].addTo(m.mapa);
  else m.camadas[id].remove();
  for (const k of ["area_recorte", "predios", "edificios", "ocupacoes"]) {
    if (m.camadas[k] && m.mapa.hasLayer(m.camadas[k])) m.camadas[k].bringToFront();
  }
}

export function mudarBase(m, id) {
  for (const [k, b] of Object.entries(m.bases)) {
    if (k === id) b.camada.addTo(m.mapa);
    else b.camada.remove();
  }
}
