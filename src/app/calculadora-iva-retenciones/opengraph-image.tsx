import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Calculadora de IVA y retenciones 2026';

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Calculadora gratis',
    titulo: '¿Cuánto facturar y cuánto te depositan?',
    detalle: 'IVA y retenciones para honorarios, RESICO y arrendamiento',
  });
}
