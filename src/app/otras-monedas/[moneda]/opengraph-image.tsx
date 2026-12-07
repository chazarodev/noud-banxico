import { datosMonedas, MONEDAS } from '@/lib/banxico/monedas';
import { fechaLarga } from '@/lib/banxico/parse';
import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Tipo de cambio de la moneda hoy';
export const revalidate = 3600;

// Sin esto, cada moneda heredaría la imagen general de /otras-monedas.
export default async function Imagen({ params }: { params: Promise<{ moneda: string }> }) {
  const { moneda } = await params;
  const m = (await datosMonedas()).find((x) => x.slug === moneda);
  const nombre = m?.nombre ?? MONEDAS.find((x) => x.slug === moneda)?.nombre ?? 'Moneda';
  return imagenOg({
    etiqueta: 'Tipo de cambio hoy',
    titulo: m ? `Pesos por ${nombre.toLowerCase()} (${m.codigo})` : nombre,
    valor: m ? `$${m.actual.valor.toFixed(m.decimales)}` : undefined,
    detalle: m ? `Publicado por Banxico el ${fechaLarga(m.actual.fecha)}` : undefined,
  });
}
