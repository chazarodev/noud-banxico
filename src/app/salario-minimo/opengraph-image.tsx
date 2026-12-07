import { formatoValor } from '@/components/graficas/formato';
import { DIAS_MES, SALARIO_MINIMO } from '@/lib/fiscal/referencias';
import { coloresOg, imagenOg, tamanoOg, tipoOg } from '@/lib/og';

const actual = SALARIO_MINIMO[0];

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = `Salario mínimo ${actual.anio} en México`;

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Salario mínimo',
    titulo: `Salario mínimo ${actual.anio} en México`,
    detalle: 'Por día, semana, quincena y mes',
    cifras: [
      { etiqueta: 'Diario, zona general', valor: formatoValor(actual.general, 'mxn'), color: coloresOg.verde },
      { etiqueta: 'Mensual, zona general', valor: formatoValor(actual.general * DIAS_MES, 'mxn'), color: coloresOg.indigo },
      { etiqueta: 'Diario, frontera norte', valor: formatoValor(actual.frontera, 'mxn'), color: coloresOg.ocre },
    ],
  });
}
