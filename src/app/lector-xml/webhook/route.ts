import type Stripe from 'stripe';
import { LECTOR } from '@/lib/lector/producto';
import { enviarCorreoCompra, stripe } from '@/lib/lector/venta';

/**
 * Aviso de Stripe al completarse un pago: manda el correo con la descarga aunque el cliente cierre la pestaña.
 * La cuenta es la misma de Noud XML, así que también llegan sus suscripciones: se ignoran.
 */
export async function POST(request: Request) {
  const firma = request.headers.get('stripe-signature');
  const secreto = process.env.LECTOR_STRIPE_WEBHOOK_SECRET;
  if (!firma || !secreto) return new Response('Falta la firma o el secreto', { status: 400 });

  let evento: Stripe.Event;
  try {
    evento = stripe().webhooks.constructEvent(await request.text(), firma, secreto);
  } catch (error) {
    console.error('[lector] Webhook rechazado', error);
    return new Response('Firma inválida', { status: 400 });
  }

  if (evento.type === 'checkout.session.completed' || evento.type === 'checkout.session.async_payment_succeeded') {
    const sesion = evento.data.object;
    const correo = sesion.customer_details?.email;
    if (sesion.metadata?.producto === LECTOR.id && sesion.payment_status === 'paid' && correo) {
      try {
        await enviarCorreoCompra(correo, sesion.id);
      } catch (error) {
        // Con 500 Stripe reintenta el aviso durante varios días.
        console.error('[lector] No se pudo enviar el correo', error);
        return new Response('Correo no enviado', { status: 500 });
      }
    }
  }
  return Response.json({ recibido: true });
}
