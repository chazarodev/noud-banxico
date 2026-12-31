import { LECTOR } from '@/lib/lector/producto';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Noud Lector: pasa tus XML del SAT a Excel';

export default function Imagen() {
  return imagenOg({
    etiqueta: `${LECTOR.nombre} para Windows`,
    titulo: 'Pasa tus XML del SAT a Excel',
    detalle: 'Ingresos, egresos, nómina, pagos y relaciones entre facturas. Sin internet.',
    sello: `$${LECTOR.precio} en un solo pago`,
  });
}
