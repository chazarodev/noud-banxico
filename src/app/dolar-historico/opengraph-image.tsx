import { formatoValor } from '@/components/graficas/formato';
import { datosDolarHistorico } from '@/lib/banxico/graficas';
import { fechaLarga } from '@/lib/banxico/parse';
import { coloresOg, imagenOg, tamanoOg, tipoOg, type CifraOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Precio del dólar histórico en México (FIX de Banxico)';
export const revalidate = 3600;

export default async function Imagen() {
  const d = await datosDolarHistorico();
  const anio = d.resumen['1a'];
  const signo = anio && anio.variacion > 0 ? '+' : '';
  const cifras = [
    d.ultimo && { etiqueta: 'FIX más reciente', valor: formatoValor(d.ultimo.valor, 'pesos', true), color: coloresOg.verde },
    anio && { etiqueta: 'Máximo del año', valor: formatoValor(anio.maximo.valor, 'pesos', true), color: coloresOg.terracota },
    anio && { etiqueta: 'Mínimo del año', valor: formatoValor(anio.minimo.valor, 'pesos', true), color: coloresOg.indigo },
    anio && { etiqueta: 'En 12 meses', valor: `${signo}${formatoValor(anio.variacion, 'porcentaje')}`, color: coloresOg.ocre },
  ].filter(Boolean) as CifraOg[];

  return imagenOg({
    etiqueta: 'Gráfica histórica',
    titulo: 'El dólar en México desde 1991',
    detalle: d.ultimo ? `FIX de Banxico al ${fechaLarga(d.ultimo.fecha)}` : undefined,
    cifras,
  });
}
