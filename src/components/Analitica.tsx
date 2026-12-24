'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  CLAVE_PUBLICIDAD,
  PIXEL_ID,
  cargarPixel,
  publicidadAceptada,
  rastrear,
  rastrearPersonalizado,
  revocarPixel,
} from '../lib/metaPixel';

/**
 * Google Analytics 4 con Consent Mode v2.
 * - Se activa solo si existe NEXT_PUBLIC_GA_ID (G-XXXXXXX). Sin la variable no se carga nada (útil en local).
 * - Analítica habilitada por omisión (aviso informativo, como permite la LFPDPPP); si la persona elige
 *   "Rechazar", se guarda en localStorage y gtag deja de usar cookies de analítica.
 * - Publicidad: el píxel de Meta (metaPixel.ts) solo se carga si la persona elige "Aceptar"; en Google
 *   (gtag) la publicidad sigue denegada porque no usamos Google Ads.
 * - Registra como evento cada clic en un elemento con data-evento (p. ej. click_noud en las tarjetas de Noud XML).
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const CLAVE = 'noud-analitica'; // 'aceptada' | 'rechazada'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const sinSuscripcion = () => () => {};

/** ¿Falta que la persona decida? Se lee de localStorage solo en el cliente. */
function faltaDecision() {
  if (!GA_ID && !PIXEL_ID) return false;
  try {
    // Se vuelve a preguntar a quien solo había decidido sobre analítica, ahora que hay píxel.
    const faltaAnalitica = GA_ID && !localStorage.getItem(CLAVE);
    const faltaPublicidad = PIXEL_ID && !localStorage.getItem(CLAVE_PUBLICIDAD);
    return Boolean(faltaAnalitica || faltaPublicidad);
  } catch {
    /* navegación privada sin almacenamiento: no se muestra el aviso */
    return false;
  }
}

export function Analitica() {
  // En el servidor y en la hidratación no se muestra; ya en el cliente se consulta localStorage.
  const faltaDecidir = useSyncExternalStore(sinSuscripcion, faltaDecision, () => false);
  const [decidido, setDecidido] = useState(false);
  const mostrarAviso = faltaDecidir && !decidido;
  const pathname = usePathname();
  const primeraRuta = useRef(true);

  // PageView del píxel en cada cambio de ruta (la primera la envía cargarPixel()).
  useEffect(() => {
    if (primeraRuta.current) {
      primeraRuta.current = false;
      return;
    }
    rastrear('PageView');
  }, [pathname]);

  useEffect(() => {
    if (!GA_ID && !PIXEL_ID) return;
    if (publicidadAceptada()) cargarPixel();

    // Eventos de clic declarados en el HTML: <a data-evento="click_noud" data-ubicacion="...">
    const alClic = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-evento]');
      if (!el) return;
      if (el.dataset.evento === 'click_noud') rastrearPersonalizado('ClickNoud', { ubicacion: el.dataset.ubicacion });
      if (!window.gtag) return;
      const href = el.getAttribute('href') ?? '';
      let campana: string | undefined;
      try {
        campana = new URL(href, location.href).searchParams.get('utm_campaign') ?? undefined;
      } catch {}
      window.gtag('event', el.dataset.evento, {
        ubicacion: el.dataset.ubicacion,
        campana,
        pagina: location.pathname,
        transport_type: 'beacon', // se envía aunque el clic lleve a otra página
      });
    };
    document.addEventListener('click', alClic);
    return () => document.removeEventListener('click', alClic);
  }, []);

  if (!GA_ID && !PIXEL_ID) return null;

  const decidir = (decision: 'aceptada' | 'rechazada') => {
    try {
      localStorage.setItem(CLAVE, decision);
      if (PIXEL_ID) localStorage.setItem(CLAVE_PUBLICIDAD, decision);
    } catch {}
    window.gtag?.('consent', 'update', { analytics_storage: decision === 'aceptada' ? 'granted' : 'denied' });
    if (decision === 'aceptada') cargarPixel();
    else revocarPixel();
    setDecidido(true);
  };

  return (
    <>
      {GA_ID && (
        <>
      <Script id="ga-consentimiento" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
var rechazada = false;
try { rechazada = localStorage.getItem('${CLAVE}') === 'rechazada'; } catch (e) {}
gtag('consent', 'default', {
  analytics_storage: rechazada ? 'denied' : 'granted',
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
});
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        </>
      )}

      {mostrarAviso && (
        <div
          role="region"
          aria-label="Aviso de cookies"
          className="fixed inset-x-2 bottom-2 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-on-cta/15 bg-cta px-3 py-2 text-xs text-on-cta shadow-lg sm:inset-x-auto sm:bottom-3 sm:right-4 sm:block sm:rounded-2xl sm:p-4 sm:text-sm"
        >
          {/* Fondo miel e índigo fijos en ambos temas: «Aceptar» va en índigo para distinguirse del fondo. */}
          {/* En el celular es una sola franja (texto corto + botones) para no tapar el resultado. */}
          <p>
            {PIXEL_ID ? (
              <>
                Usamos cookies de analítica y de Meta
                <span className="hidden sm:inline">
                  {' '}
                  para saber qué páginas son útiles y para medir y mostrar anuncios de Noud XML
                </span>
                .
              </>
            ) : (
              <>
                Usamos cookies de Google Analytics<span className="hidden sm:inline"> para saber qué páginas son útiles</span>. No las usamos para publicidad.
              </>
            )}
            {process.env.NEXT_PUBLIC_PRIVACIDAD_URL && (
              <>
                {' '}
                <a href={process.env.NEXT_PUBLIC_PRIVACIDAD_URL} className="underline underline-offset-2">
                  Aviso de privacidad
                </a>
                .
              </>
            )}
          </p>
          <div className="flex shrink-0 justify-end gap-1 sm:mt-3 sm:gap-2">
            <button
              type="button"
              onClick={() => decidir('rechazada')}
              className="rounded-lg border border-on-cta/40 px-2 py-1.5 font-medium hover:bg-cta-hover sm:rounded-xl sm:px-3"
            >
              Rechazar
            </button>
            <button
              type="button"
              onClick={() => decidir('aceptada')}
              className="rounded-lg border border-on-cta bg-on-cta px-2.5 py-1.5 font-medium text-cta hover:bg-on-cta/90 sm:rounded-xl sm:px-3"
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </>
  );
}