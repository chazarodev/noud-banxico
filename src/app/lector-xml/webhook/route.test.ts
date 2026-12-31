import Stripe from 'stripe';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
import { POST } from './route';

const SECRETO = 'whsec_prueba';
const correoFalso = vi.fn();

beforeEach(() => {
  vi.stubEnv('LECTOR_STRIPE_SECRET_KEY', 'sk_test_x');
  vi.stubEnv('LECTOR_STRIPE_WEBHOOK_SECRET', SECRETO);
  vi.stubEnv('RESEND_API_KEY', 're_x');
  correoFalso.mockReset().mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', correoFalso);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

function aviso(sesion: Record<string, unknown> = {}, secreto = SECRETO) {
  const cuerpo = JSON.stringify({
    id: 'evt_1', object: 'event', type: 'checkout.session.completed',
    data: { object: {
      id: 'cs_test_a1B2c3D4e5F6', payment_status: 'paid', metadata: { producto: 'noud-lector' },
      customer_details: { email: 'cliente@ejemplo.com' }, ...sesion,
    } },
  });
  const firma = new Stripe('sk_test_x').webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto });
  return new Request('http://localhost/webhook', { method: 'POST', body: cuerpo, headers: { 'stripe-signature': firma } });
}

it('manda el enlace de descarga a quien pagó', async () => {
  expect((await POST(aviso())).status).toBe(200);
  expect(correoFalso).toHaveBeenCalledTimes(1);
  const correo = JSON.parse(correoFalso.mock.calls[0][1].body);
  expect(correo.to).toEqual(['cliente@ejemplo.com']);
  expect(correo.text).toContain('/lector-xml/volver?session_id=cs_test_a1B2c3D4e5F6');
});

it('ignora las suscripciones de Noud XML y lo que no está pagado', async () => {
  expect((await POST(aviso({ metadata: { planId: '2' } }))).status).toBe(200);
  expect((await POST(aviso({ payment_status: 'unpaid' }))).status).toBe(200);
  expect(correoFalso).not.toHaveBeenCalled();
});

it('rechaza avisos con firma falsa', async () => {
  expect((await POST(aviso({}, 'whsec_otro'))).status).toBe(400);
  expect(correoFalso).not.toHaveBeenCalled();
});

it('pide a Stripe reintentar si el correo falla', async () => {
  correoFalso.mockResolvedValue(new Response('caído', { status: 503 }));
  expect((await POST(aviso())).status).toBe(500);
});
