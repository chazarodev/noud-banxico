import { formatoValor, mesLargo } from '@/components/graficas/formato';
import { datosInflacion } from '@/lib/banxico/graficas';
import { coloresOg, imagenOg, tamanoOg, tipoOg, type CifraOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Inflación en México hoy: general y subyacente';
export const revalidate = 3600;

export default async function Imagen() {
  const d = await datosInflacion();
  const general = d.general.at(-1);
  const subyacente = d.subyacente.at(-1);
  // Mismos colores que la gráfica de la página: general en terracota, subyacente en índigo.
  const cifras = [
    general && { etiqueta: 'Inflación anual', valor: formatoValor(general.valor, 'porcentaje'), color: coloresOg.terracota },
    subyacente && { etiqueta: 'Subyacente anual', valor: formatoValor(subyacente.valor, 'porcentaje'), color: coloresOg.indigo },
    d.mensual !== null && { etiqueta: 'Variación mensual', valor: formatoValor(d.mensual, 'porcentaje'), color: coloresOg.ocre },
  ].filter(Boolean) as CifraOg[];

  return imagenOg({
    etiqueta: 'Inflación en México',
    titulo: general ? `Inflación de ${mesLargo(general.mes)}` : 'Inflación en México hoy',
    detalle: 'Gráfica histórica y calculadora de poder adquisitivo',
    cifras,
  });
}
