import { esFechaISO, fechaLarga } from '@/lib/banxico/parse';
import { buscarFecha } from '@/lib/banxico/tipo-de-cambio';
import { datosUdis } from '@/lib/banxico/udis';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Valor de la UDI en la fecha';
export const revalidate = 86400;

// Sin esto, las páginas por fecha heredarían la imagen de "hoy" de la página padre.
export default async function Imagen({ params }: { params: Promise<{ fecha: string }> }) {
  const { fecha } = await params;
  const d = await datosUdis();
  const enRango = esFechaISO(fecha) && d.primeraFecha && d.ultimaFecha && fecha >= d.primeraFecha && fecha <= d.ultimaFecha;
  const r = enRango ? buscarFecha(d.puntos, fecha) : null;
  return imagenOg({
    etiqueta: 'Valor de la UDI',
    titulo: esFechaISO(fecha) ? fechaLarga(fecha) : 'Fecha no válida',
    valor: r ? `$${r.punto.valor.toFixed(6)}` : undefined,
    detalle: r ? 'Pesos por UDI según el Banco de México' : undefined,
  });
}
