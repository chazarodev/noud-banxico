import { LECTOR, VENTA_VISIBLE } from '@/lib/lector/producto';
import { leerUtm } from '@/lib/lector/reglas';
import { stripe, ventaLista } from '@/lib/lector/venta';
import { SITE_URL, url } from '@/lib/sitio';

/** Crea el pago único en Stripe y manda al cliente a pagar. */
export async function POST(request: Request) {
  if (!VENTA_VISIBLE || !ventaLista()) return Response.redirect(url(LECTOR.ruta), 303);
  if (request.headers.get('origin') !== new URL(SITE_URL).origin) return new Response('Origen no permitido', { status: 403 });

  try {
    const formulario = await request.formData();
    const sesion = await stripe().checkout.sessions.create({
      mode: 'payment',
      locale: 'es-419',
      submit_type: 'pay',
      allowed_payment_method_types: ['card'], // con OXXO el pago tarda horas; se puede sumar después
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: LECTOR.moneda.toLowerCase(),
            unit_amount: LECTOR.precio * 100,
            product_data: {
              name: LECTOR.nombre,
              description: 'Programa para Windows que pasa tus XML del SAT a Excel. Pago único, IVA incluido.',
            },
          },
        },
      ],
      metadata: { producto: LECTOR.id, ...leerUtm((clave) => formulario.get(clave)) },
      payment_intent_data: { description: LECTOR.nombre, metadata: { producto: LECTOR.id } },
      success_url: `${url(LECTOR.ruta)}/volver?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: url(LECTOR.ruta),
    });
    return Response.redirect(sesion.url!, 303);
  } catch (error) {
    console.error('[lector] No se pudo iniciar el pago', error);
    return Response.redirect(`${url(LECTOR.ruta)}?error=pago`, 303);
  }
}
