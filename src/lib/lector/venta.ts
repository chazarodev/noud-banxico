import 'server-only';
import { createHash } from 'node:crypto';
import { AwsClient } from 'aws4fetch';
import Stripe from 'stripe';
import { SITE_URL, url } from '@/lib/sitio';
import { LECTOR } from './producto';
import { type EstadoCompra, esIdSesion, esPruebaEnPublico, estadoCompra, faltantes } from './reglas';

// El id de la sesión de Stripe es la llave de la descarga. Viaja en una cookie httpOnly y no en la URL
// de la página, porque Google Analytics y Meta reciben la URL completa.
export const COOKIE_COMPRA = 'noud-lector-compra';

export function stripe(): Stripe {
  const clave = process.env.LECTOR_STRIPE_SECRET_KEY;
  if (!clave) throw new Error('Falta LECTOR_STRIPE_SECRET_KEY');
  if (esPruebaEnPublico(clave, SITE_URL)) throw new Error('Clave de prueba de Stripe en el sitio público');
  return new Stripe(clave);
}

/** ¿Se puede comprar ahora? Si falta configuración lo registra y la página muestra «Muy pronto». */
export function ventaLista(): boolean {
  const faltan = faltantes(process.env, SITE_URL);
  if (faltan.length) console.warn('[lector] Venta desactivada. Falta:', faltan.join(', '));
  return faltan.length === 0;
}

export const enlaceCompra = (sesionId: string) => url(`${LECTOR.ruta}/volver?session_id=${sesionId}`);

/** Referencia de la compra para analítica: no sirve para descargar. */
export const referencia = (sesionId: string) => createHash('sha256').update(sesionId).digest('hex').slice(0, 16);

/** Consulta la compra en Stripe. Lanza si Stripe no responde: no es lo mismo que una compra inválida. */
export async function consultarCompra(sesionId: unknown): Promise<{ estado: EstadoCompra; correo?: string }> {
  if (!esIdSesion(sesionId)) return { estado: 'invalida' };
  try {
    const s = await stripe().checkout.sessions.retrieve(sesionId, { expand: ['payment_intent.latest_charge'] });
    return { estado: estadoCompra(s), correo: s.customer_details?.email ?? undefined };
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) return { estado: 'invalida' };
    throw error;
  }
}

/** Enlace temporal (5 minutos) al ejecutable en el bucket privado de Cloudflare R2. */
export async function urlDescarga(): Promise<string> {
  const { LECTOR_R2_ENDPOINT, LECTOR_R2_BUCKET, LECTOR_R2_ACCESS_KEY_ID, LECTOR_R2_SECRET_ACCESS_KEY } = process.env;
  if (!LECTOR_R2_ENDPOINT || !LECTOR_R2_BUCKET || !LECTOR_R2_ACCESS_KEY_ID || !LECTOR_R2_SECRET_ACCESS_KEY)
    throw new Error('Falta la configuración de R2');
  const archivo = process.env.LECTOR_R2_ARCHIVO ?? 'NoudLector.exe';
  const destino = new URL(`${LECTOR_R2_ENDPOINT.replace(/\/$/, '')}/${LECTOR_R2_BUCKET}/${encodeURIComponent(archivo)}`);
  destino.searchParams.set('X-Amz-Expires', '300');
  destino.searchParams.set('response-content-disposition', 'attachment; filename="NoudLector.exe"');
  const r2 = new AwsClient({
    accessKeyId: LECTOR_R2_ACCESS_KEY_ID,
    secretAccessKey: LECTOR_R2_SECRET_ACCESS_KEY,
    service: 's3',
    region: 'auto',
  });
  return (await r2.sign(destino, { aws: { signQuery: true } })).url;
}

/** Correo con el enlace: quien compra desde el celular lo abre después en su computadora. */
export async function enviarCorreoCompra(correo: string, sesionId: string): Promise<void> {
  const enlace = enlaceCompra(sesionId);
  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `lector-${referencia(sesionId)}`, // Stripe puede repetir el aviso: un solo correo
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? 'Noud XML <no-reply@send.noudxml.com>',
      to: [correo],
      reply_to: LECTOR.soporte,
      subject: `Tu descarga de ${LECTOR.nombre}`,
      text: `Gracias por tu compra.\n\nDescarga ${LECTOR.nombre} desde tu computadora con Windows:\n${enlace}\n\nEl enlace funciona durante ${LECTOR.diasDescarga} días. No lo compartas: es tu comprobante para descargar.\n\n¿Necesitas ayuda o factura? Responde a este correo.\n\nNoud XML`,
      html: `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#FAF9F6;color:#1F2147">
<h1 style="font-family:Georgia,serif;font-size:24px;margin:0 0 16px">Gracias por tu compra</h1>
<p style="line-height:1.6;margin:0 0 24px">Abre este correo en tu computadora con Windows y descarga ${LECTOR.nombre}.</p>
<p style="margin:0 0 24px"><a href="${enlace}" style="display:inline-block;background:#F2D091;color:#1F2147;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600">Descargar ${LECTOR.nombre}</a></p>
<p style="line-height:1.6;color:#5C608A;font-size:14px;margin:0">El enlace funciona durante ${LECTOR.diasDescarga} días. No lo compartas: es tu comprobante para descargar. ¿Necesitas ayuda o factura? Responde a este correo.</p>
</div>`,
    }),
  });
  if (!respuesta.ok) throw new Error(`Resend respondió ${respuesta.status}: ${await respuesta.text()}`);
}
