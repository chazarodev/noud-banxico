import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Convertidor de dólares a pesos con el tipo de cambio DOF';

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Convertidor gratis',
    titulo: 'Dólares a pesos con el tipo de cambio DOF',
    detalle: 'El tipo de cambio que corresponde a la fecha de tu factura o pago',
  });
}
