import { EJERCICIO } from '@/lib/fiscal/isr-2026';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = `Calculadora de ISR por sueldos ${EJERCICIO}`;

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Calculadora gratis',
    titulo: `¿Cuánto ISR te retienen de tu sueldo en ${EJERCICIO}?`,
    detalle: 'Semanal, quincenal o mensual, con subsidio para el empleo y desglose paso a paso',
  });
}
