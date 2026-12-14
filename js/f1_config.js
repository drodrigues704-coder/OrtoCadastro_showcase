/* f1: configuração do frontend. Os caminhos dos dados vêm do catálogo. */

export const DADOS = "data/";

export const ZOOM_MAXIMO = 23;      // acima de 21 os tiles são só ampliados
export const ZOOM_ROTULOS = 19;

export const CORES_USO = {
  "Habitação": "#2b8fe6", "Garagem": "#f2d21b", "Anexo": "#d6308f", "Telheiro": "#1fa37a",
};
export const COR_OUTRO_USO = "#cfd6dc";
export const TINTA = "#14253a";
export const COR_Z = { acima: "#e66101", abaixo: "#5e3c99" };

export const PT_TM06 = "+proj=tmerc +lat_0=39.6682583333333 +lon_0=-8.13310833333333 +k=1 "
  + "+x_0=0 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs";
