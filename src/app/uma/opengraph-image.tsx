import { formatoValor } from '@/components/graficas/formato';
import { UMA } from '@/lib/fiscal/referencias';
import { coloresOg, imagenOg, tamanoOg, tipoOg } from '@/lib/og';

const actual = UMA[0];

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = `Valor de la UMA ${actual.anio}`;

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Unidad de Medida y Actualización',
    titulo: `Valor de la UMA ${actual.anio}`,
    detalle: 'Convierte UMA a pesos y consulta los valores de años anteriores',
    cifras: [
      { etiqueta: 'Diaria', valor: formatoValor(actual.diario, 'mxn'), color: coloresOg.verde },
      { etiqueta: 'Mensual', valor: formatoValor(actual.mensual, 'mxn'), color: coloresOg.indigo },
      { etiqueta: 'Anual', valor: formatoValor(actual.anual, 'mxn'), color: coloresOg.ocre },
    ],
  });
}
