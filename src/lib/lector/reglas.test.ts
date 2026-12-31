import { describe, expect, it } from 'vitest';
import { LECTOR } from './producto';
import { esIdSesion, esPruebaEnPublico, estadoCompra, faltantes, leerUtm } from './reglas';

const AHORA = Date.UTC(2027, 0, 15);
const sesion = (cambios = {}) => ({
  created: AHORA / 1000 - 3600,
  payment_status: 'paid',
  metadata: { producto: LECTOR.id } as Record<string, string>,
  payment_intent: { latest_charge: { refunded: false } },
  ...cambios,
});

describe('estadoCompra', () => {
  it('permite descargar una compra pagada', () => expect(estadoCompra(sesion(), AHORA)).toBe('lista'));
  it('rechaza sesiones de otros productos, como las suscripciones de Noud XML', () => {
    expect(estadoCompra(sesion({ metadata: { planId: '2' } }), AHORA)).toBe('invalida');
    expect(estadoCompra(sesion({ metadata: null }), AHORA)).toBe('invalida');
  });
  it('no entrega sin pago', () => {
    expect(estadoCompra(sesion({ payment_status: 'unpaid' }), AHORA)).toBe('pendiente');
    expect(estadoCompra(sesion({ payment_status: 'no_payment_required' }), AHORA)).toBe('pendiente');
  });
  it('retira la descarga tras un reembolso', () =>
    expect(estadoCompra(sesion({ payment_intent: { latest_charge: { refunded: true } } }), AHORA)).toBe('reembolsada'));
  it('vence a los 30 días', () => {
    const dias = (n: number) => sesion({ created: AHORA / 1000 - n * 86400 });
    expect(estadoCompra(dias(30), AHORA)).toBe('lista');
    expect(estadoCompra(dias(31), AHORA)).toBe('vencida');
  });
});

it('esIdSesion solo acepta ids de Checkout', () => {
  expect(esIdSesion('cs_test_a1B2c3D4e5F6')).toBe(true);
  expect(esIdSesion('pi_123456789012')).toBe(false);
  expect(esIdSesion('cs_test_abc/../../customers')).toBe(false);
  expect(esIdSesion(undefined)).toBe(false);
});

it('leerUtm conserva solo las UTM y limita su tamaño', () => {
  const datos: Record<string, unknown> = { utm_source: 'meta', utm_campaign: 'x'.repeat(300), utm_medium: ['a', 'b'], producto: 'otro' };
  const utm = leerUtm((c) => datos[c]);
  expect(utm.utm_source).toBe('meta');
  expect(utm.utm_campaign).toHaveLength(100);
  expect(Object.keys(utm)).toEqual(['utm_source', 'utm_campaign']);
});

describe('configuración', () => {
  const completa = {
    LECTOR_STRIPE_SECRET_KEY: 'sk_test_x', LECTOR_STRIPE_WEBHOOK_SECRET: 'whsec_x', LECTOR_R2_ENDPOINT: 'https://r2',
    LECTOR_R2_BUCKET: 'b', LECTOR_R2_ACCESS_KEY_ID: 'a', LECTOR_R2_SECRET_ACCESS_KEY: 's', RESEND_API_KEY: 're',
  };
  it('acepta claves de prueba solo en local', () => {
    expect(faltantes(completa, 'http://localhost:3000/indicadores')).toEqual([]);
    expect(faltantes(completa, 'https://noudxml.com/indicadores')).toHaveLength(1);
    expect(esPruebaEnPublico('sk_live_x', 'https://noudxml.com/indicadores')).toBe(false);
  });
  it('nombra lo que falta', () =>
    expect(faltantes({ ...completa, LECTOR_R2_BUCKET: '' }, 'http://localhost:3000')).toEqual(['LECTOR_R2_BUCKET']));
});
