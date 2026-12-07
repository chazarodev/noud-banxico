import { hoyCDMX } from '@/lib/banxico/parse';
import { TASA_MORA_POR_ANIO } from '@/lib/fiscal/actualizacion';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Calculadora de actualización y recargos SAT';
export const revalidate = 86400;

export default function Imagen() {
  const anio = Number(hoyCDMX().slice(0, 4));
  const tasa = TASA_MORA_POR_ANIO[anio];
  return imagenOg({
    etiqueta: 'Calculadora gratis',
    titulo: '¿Pagaste tarde al SAT? Calcula actualización y recargos',
    detalle: tasa
      ? `Factor con INPC (art. 17-A CFF) y recargos de ${tasa.toLocaleString('es-MX')} % mensual en ${anio}`
      : 'Factor con INPC (art. 17-A CFF) y recargos por mora',
  });
}
