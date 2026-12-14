/* f8: o estado da vista vive no URL, para se poder partilhar. */

export function ler(catalogo, bases) {
  const q = new URLSearchParams(location.search);
  const ids = catalogo.camadas.map((c) => c.id);
  const pedidas = q.get("camadas");
  const vista = (q.get("vista") ?? "").split("/").map(Number);
  return {
    camadas: pedidas === null
      ? catalogo.camadas.filter((c) => c.visivel).map((c) => c.id)
      : ids.filter((i) => pedidas.split(",").includes(i)),
    base: [...Object.keys(bases), "nenhuma"].includes(q.get("base")) ? q.get("base") : Object.keys(bases)[0],
    sec: q.get("sec") === "metodo" ? "metodo" : "cadastro",
    vista: vista.length === 3 && vista.every(Number.isFinite) ? { zoom: vista[0], centro: [vista[1], vista[2]] } : null,
  };
}

export function escrever(estado, mapa) {
  const c = mapa.getCenter();
  const partes = [`vista=${mapa.getZoom()}/${c.lat.toFixed(6)}/${c.lng.toFixed(6)}`,
    `camadas=${estado.camadas.join(",")}`, `base=${estado.base}`];
  if (estado.sec === "metodo") partes.push("sec=metodo");
  history.replaceState(null, "", `?${partes.join("&")}`);
}
