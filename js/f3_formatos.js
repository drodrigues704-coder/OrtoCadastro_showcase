/* f3: números, datas e construção de HTML. Os valores entram sempre como texto. */

const formatos = new Map();
export function num(v, casas = 0) {
  if (!formatos.has(casas)) {
    formatos.set(casas, new Intl.NumberFormat("pt-PT",
      { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: "always", signDisplay: "negative" }));
  }
  return formatos.get(casas).format(v).replace("-", "−");
}
export const comSinal = (v, casas = 1) => (v > 0 ? "+" : "") + num(v, casas);
export const data = (iso) => new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

/** el("td", {class: "x"}, "texto", outroElemento) */
export function el(nome, atributos = {}, ...filhos) {
  const e = document.createElement(nome);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  e.append(...filhos.filter((f) => f !== null && f !== undefined));
  return e;
}

/** Tabela simples. A primeira célula de cada linha é o cabeçalho da linha. */
export function tabela({ legenda, colunas, linhas, total }) {
  const linha = ([cabeca, ...resto], classe) => el("tr", classe ? { class: classe } : {},
    el("th", { scope: "row" }, ...[cabeca].flat()), ...resto.map((v) => el("td", {}, v)));
  return el("table", {},
    legenda ? el("caption", {}, legenda) : null,
    colunas ? el("thead", {}, el("tr", {}, ...colunas.map((c) => el("th", { scope: "col" }, c)))) : null,
    el("tbody", {}, ...linhas.map((l) => linha(l)), total ? linha(total, "total") : null));
}

// Casas decimais que fogem à regra (1 casa com unidade, 0 sem unidade)
const CASAS = { e_m: 3, n_m: 3, erro_px: 1 };
const COM_SINAL = ["erro_e_cm", "erro_n_cm", "erro_z_cm"];

/** Valor de um atributo, com a unidade descrita no catálogo. */
export function valor(v, campo) {
  if (v === null || v === undefined || v === "") return "sem dados";
  if (typeof v === "boolean") return v ? "sim" : "não";
  if (typeof v === "string") return v;
  const casas = CASAS[campo.nome] ?? (campo.unidade ? 1 : 0);
  const texto = COM_SINAL.includes(campo.nome) ? comSinal(v, casas) : num(v, casas);
  return campo.unidade ? `${texto} ${campo.unidade}` : texto;
}
