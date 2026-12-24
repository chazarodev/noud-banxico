/**
 * Píxel de Meta, solo con consentimiento de publicidad.
 * - No se carga nada si no existe NEXT_PUBLIC_META_PIXEL_ID o si la persona no aceptó (clave 'noud-publicidad').
 * - Sin configuración automática de eventos (no lee formularios ni botones) y sin coincidencia avanzada:
 *   solo se envían los eventos que este código manda de forma explícita.
 * - PageView manual: se desactiva el rastreo automático de cambios de ruta del píxel (disablePushState)
 *   para que nunca mida páginas en las que no montamos <Analitica /> (p. ej. el panel privado de Noud).
 * Copia idéntica en el sitio de indicadores y en Noud XML: comparten la clave de localStorage (mismo dominio).
 */
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
export const CLAVE_PUBLICIDAD = 'noud-publicidad'; // 'aceptada' | 'rechazada'

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState?: boolean;
  allowDuplicatePageViews?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

export function publicidadAceptada(): boolean {
  try {
    return localStorage.getItem(CLAVE_PUBLICIDAD) === 'aceptada';
  } catch {
    return false;
  }
}

/** Carga fbevents.js e inicia el píxel. Llamarla solo con consentimiento; es idempotente. */
export function cargarPixel() {
  if (!PIXEL_ID || typeof window === 'undefined' || window.fbq) return;

  // Equivalente al código base de Meta, sin <script> en línea.
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  fbq.disablePushState = true;
  // Sin esto fbevents.js descarta todo PageView después del primero, y los cambios de ruta no se cuentan.
  fbq.allowDuplicatePageViews = true;
  window.fbq = fbq;
  window._fbq = fbq;

  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);

  fbq('set', 'autoConfig', false, PIXEL_ID);
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');
}

/** Retira el consentimiento si el píxel ya estaba cargado en esta visita. */
export function revocarPixel() {
  window.fbq?.('consent', 'revoke');
}

/** Evento estándar de Meta (PageView, CompleteRegistration, Lead…). No hace nada sin píxel cargado. */
export function rastrear(evento: string, datos?: Record<string, unknown>) {
  window.fbq?.('track', evento, datos);
}

/** Evento personalizado (p. ej. ClickNoud). */
export function rastrearPersonalizado(evento: string, datos?: Record<string, unknown>) {
  window.fbq?.('trackCustom', evento, datos);
}