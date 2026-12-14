/* f6: cortina entre o mapa de base (esquerda) e o ortomosaico de drone (direita). */

export function criarComparador(mapa, aoLigar) {
  const botao = document.getElementById("comparar"), divisor = document.getElementById("divisor");
  const painel = mapa.getPane("orto");
  let ativo = false, fracao = .5;

  function cortar() {
    if (!ativo) {
      painel.style.clip = "";
      return;
    }
    const t = mapa.getSize(), x = t.x * fracao;
    const a = mapa.containerPointToLayerPoint([x, 0]), b = mapa.containerPointToLayerPoint([t.x, t.y]);
    painel.style.clip = `rect(${a.y}px, ${b.x}px, ${b.y}px, ${a.x}px)`;
    divisor.style.left = `${x}px`;
    divisor.setAttribute("aria-valuenow", Math.round(fracao * 100));
  }

  function mover(f) {
    fracao = Math.min(.97, Math.max(.03, f));
    cortar();
  }

  botao.addEventListener("click", () => {
    ativo = !ativo;
    divisor.hidden = !ativo;
    botao.setAttribute("aria-pressed", ativo);
    botao.textContent = ativo ? "Terminar comparação" : "Comparar com a base";
    cortar();
    if (ativo) aoLigar();
  });
  divisor.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    divisor.setPointerCapture(e.pointerId);
    divisor.focus({ focusVisible: false });
  });
  divisor.addEventListener("pointermove", (e) => {
    if (!divisor.hasPointerCapture(e.pointerId)) return;
    const r = mapa.getContainer().getBoundingClientRect();
    mover((e.clientX - r.left) / r.width);
  });
  divisor.addEventListener("keydown", (e) => {
    const passo = { ArrowLeft: -.02, ArrowRight: .02, PageDown: -.1, PageUp: .1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    mover(fracao + passo);
  });
  mapa.on("move zoomend resize", cortar);
}
