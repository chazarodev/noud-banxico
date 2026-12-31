// Reglas de la venta, sin red ni secretos (con pruebas en reglas.test.ts).
import { LECTOR } from './producto';

export type EstadoCompra = 'lista' | 'pendiente' | 'reembolsada' | 'vencida' | 'invalida';

/** Lo que se usa de una Checkout Session de Stripe con payment_intent.latest_charge expandido. */
export type SesionCompra = {
  created: number; // segundos
  payment_status: string;
  metadata: Record<string, string> | null;
  payment_intent?: unknown;
};

export const esIdSesion = (id: unknown): id is string =>
  typeof id === 'string' && /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id);

function reembolsada(s: SesionCompra): boolean {
  const cargo = (s.payment_intent as { latest_charge?: { refunded?: boolean } } | null | undefined)?.latest_charge;
  return cargo?.refunded === true;
}

/** ¿Esta sesión da derecho a descargar? Solo 'lista' lo da. */
export function estadoCompra(s: SesionCompra, ahora = Date.now()): EstadoCompra {
  if (s.metadata?.producto !== LECTOR.id) return 'invalida';
  if (s.payment_status !== 'paid') return 'pendiente';
  if (reembolsada(s)) return 'reembolsada';
  if (ahora > (s.created + LECTOR.diasDescarga * 86400) * 1000) return 'vencida';
  return 'lista';
}

const UTMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;

/** UTM de la visita. Se guardan en la compra de Stripe: miden campañas aunque se rechacen las cookies. */
export function leerUtm(leer: (clave: string) => unknown): Record<string, string> {
  const utm: Record<string, string> = {};
  for (const clave of UTMS) {
    const valor = leer(clave);
    if (typeof valor === 'string' && valor.trim()) utm[clave] = valor.trim().slice(0, 100);
  }
  return utm;
}

type Entorno = Record<string, string | undefined>;

/** Una clave de prueba en el sitio público regalaría el programa con la tarjeta 4242. */
export const esPruebaEnPublico = (clave: string | undefined, sitio: string) =>
  /^(sk|rk)_test_/.test(clave ?? '') && sitio.startsWith('https://');

/** Configuración que falta para poder vender. Vacío = todo listo. */
export function faltantes(env: Entorno, sitio: string): string[] {
  const faltan = [
    'LECTOR_STRIPE_SECRET_KEY',
    'LECTOR_STRIPE_WEBHOOK_SECRET',
    'LECTOR_R2_ENDPOINT',
    'LECTOR_R2_BUCKET',
    'LECTOR_R2_ACCESS_KEY_ID',
    'LECTOR_R2_SECRET_ACCESS_KEY',
    'RESEND_API_KEY',
  ].filter((clave) => !env[clave]);
  if (esPruebaEnPublico(env.LECTOR_STRIPE_SECRET_KEY, sitio))
    faltan.push('LECTOR_STRIPE_SECRET_KEY de producción (la actual es de prueba)');
  return faltan;
}
