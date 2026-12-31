import { cookies } from 'next/headers';
import { LECTOR } from '@/lib/lector/producto';
import { esIdSesion } from '@/lib/lector/reglas';
import { COOKIE_COMPRA } from '@/lib/lector/venta';
import { SITE_URL, url } from '@/lib/sitio';

/** Entrada desde Stripe y desde el correo: pasa el id a una cookie y limpia la URL antes de medir la visita. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('session_id');
  if (esIdSesion(id)) {
    (await cookies()).set(COOKIE_COMPRA, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: SITE_URL.startsWith('https://'),
      path: `${new URL(SITE_URL).pathname}${LECTOR.ruta}`,
      maxAge: LECTOR.diasDescarga * 86400,
    });
  }
  return Response.redirect(url(`${LECTOR.ruta}/gracias`), 303);
}
