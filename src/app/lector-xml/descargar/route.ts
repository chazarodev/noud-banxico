import { cookies } from 'next/headers';
import { LECTOR } from '@/lib/lector/producto';
import { COOKIE_COMPRA, consultarCompra, urlDescarga } from '@/lib/lector/venta';
import { url } from '@/lib/sitio';

/** Entrega el ejecutable solo si Stripe confirma el pago en este momento. */
export async function GET() {
  const gracias = url(`${LECTOR.ruta}/gracias`);
  try {
    const { estado } = await consultarCompra((await cookies()).get(COOKIE_COMPRA)?.value);
    return Response.redirect(estado === 'lista' ? await urlDescarga() : gracias, 303);
  } catch (error) {
    console.error('[lector] No se pudo entregar la descarga', error);
    return Response.redirect(`${gracias}?error=descarga`, 303);
  }
}
