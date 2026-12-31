'use client';

import { useEffect } from 'react';
import { PIXEL_ID, cargarPixel, publicidadAceptada, rastrear } from '@/lib/metaPixel';

type Props = {
  ga: string; // evento de Google Analytics, p. ej. 'purchase'
  meta: string; // evento estándar de Meta, p. ej. 'Purchase'
  datosGa: Record<string, unknown>;
  datosMeta: Record<string, unknown>;
  /** Con clave, el evento se envía una sola vez por navegador (recargar no duplica la compra). */
  clave?: string;
};

function yaEnviado(clave: string | undefined, destino: string): boolean {
  if (!clave) return false;
  try {
    const llave = `noud-evento-${destino}-${clave}`;
    if (localStorage.getItem(llave)) return true;
    localStorage.setItem(llave, '1');
  } catch {}
  return false;
}

/**
 * Envía un evento de comercio al cargar la página. Espera a que exista gtag y a que la persona acepte la
 * publicidad (quien llega de un anuncio decide segundos después de entrar); sin permiso no envía nada a Meta.
 */
export function MedirEvento({ ga, meta, datosGa, datosMeta, clave }: Props) {
  // Texto: los objetos cambian de identidad en cada render y repetirían el evento.
  const datos = JSON.stringify([datosGa, datosMeta]);

  useEffect(() => {
    const [paraGa, paraMeta] = JSON.parse(datos) as Record<string, unknown>[];
    let faltaGa = Boolean(process.env.NEXT_PUBLIC_GA_ID);
    let faltaMeta = Boolean(PIXEL_ID);

    const intentar = () => {
      if (faltaGa && window.gtag) {
        faltaGa = false;
        if (!yaEnviado(clave, 'ga')) window.gtag('event', ga, paraGa);
      }
      if (faltaMeta && publicidadAceptada()) {
        faltaMeta = false;
        cargarPixel();
        if (!yaEnviado(clave, 'meta')) rastrear(meta, paraMeta);
      }
      if (!faltaGa && !faltaMeta) clearInterval(reloj);
    };
    const reloj = setInterval(intentar, 500);
    return () => clearInterval(reloj);
  }, [ga, meta, datos, clave]);

  return null;
}
