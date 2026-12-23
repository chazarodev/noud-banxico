/**
 * Isotipo de Noud XML, en línea para no depender de rutas de /public con basePath.
 * Colores «día» y «noche» de la guía de marca: salen de los tokens, así que cambian solos con el tema.
 */
export function NoudMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="2 2 60 60" className={className} aria-hidden="true">
      <path
        d="M14 50V32A18 18 0 0 1 50 32V50"
        fill="none"
        stroke="var(--color-logo-arc)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="14" cy="50" r="9.5" fill="var(--color-brand)" />
      <circle cx="50" cy="50" r="9.5" fill="var(--color-brand)" />
      <circle cx="32" cy="14" r="10" fill="var(--color-info)" />
    </svg>
  );
}
