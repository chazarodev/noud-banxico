import { fechaLarga } from '@/lib/banxico/parse';
import { datosUdis } from '@/lib/banxico/udis';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Valor de la UDI hoy';
export const revalidate = 3600;

export default async function Imagen() {
  const d = await datosUdis();
  return imagenOg({
    etiqueta: 'UDIS hoy',
    titulo: 'Valor de la UDI en pesos',
    valor: d.actual ? `$${d.actual.punto.valor.toFixed(6)}` : undefined,
    detalle: d.actual ? `Banxico, ${fechaLarga(d.hoy)}` : 'Valor diario publicado por Banxico',
  });
}
