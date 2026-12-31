'use client';

import { useEffect, useState } from 'react';
import { DATOS_GA, DATOS_META, LECTOR } from '@/lib/lector/producto';
import { rastrear } from '@/lib/metaPixel';

/** Formulario normal hacia /pagar: funciona aunque falle el JavaScript, que solo mide y evita el doble clic. */
export function BotonComprar({ accion, utm, ubicacion }: { accion: string; utm: Record<string, string>; ubicacion: string }) {
  const [enviando, setEnviando] = useState(false);

  // Al volver de Stripe con «Atrás», el navegador restaura la página con el botón bloqueado.
  useEffect(() => {
    const restaurar = (e: PageTransitionEvent) => {
      if (e.persisted) setEnviando(false);
    };
    window.addEventListener('pageshow', restaurar);
    return () => window.removeEventListener('pageshow', restaurar);
  }, []);

  return (
    <form
      action={accion}
      method="post"
      onSubmit={() => {
        window.gtag?.('event', 'begin_checkout', { ...DATOS_GA, ubicacion, transport_type: 'beacon' });
        rastrear('InitiateCheckout', DATOS_META);
        setEnviando(true);
      }}
    >
      {Object.entries(utm).map(([clave, valor]) => (
        <input key={clave} type="hidden" name={clave} value={valor} />
      ))}
      <button
        type="submit"
        disabled={enviando}
        className="cursor-pointer rounded-full bg-cta px-7 py-3.5 font-semibold text-on-cta shadow-sm transition hover:bg-cta-hover disabled:cursor-wait disabled:opacity-70"
      >
        {enviando ? 'Abriendo el pago…' : `Comprar por $${LECTOR.precio}`}
      </button>
    </form>
  );
}
