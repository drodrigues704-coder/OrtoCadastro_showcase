/* f2: leitura do catálogo e das camadas. */
import { DADOS } from "./f1_config.js";

async function lerJson(caminho) {
  const r = await fetch(DADOS + caminho);
  if (!r.ok) throw new Error(`${caminho}: HTTP ${r.status}`);
  return r.json();
}

/** Catálogo e GeoJSON de todas as camadas vetoriais que ele lista. */
export async function carregar() {
  const catalogo = await lerJson("catalog.json");
  const vetoriais = catalogo.camadas.filter((c) => c.tipo === "geojson");
  const dados = await Promise.all(vetoriais.map((c) => lerJson(c.caminho)));
  return { catalogo, geojson: Object.fromEntries(vetoriais.map((c, i) => [c.id, dados[i]])) };
}
