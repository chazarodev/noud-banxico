import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { MedirEvento } from '@/components/lector/MedirEvento';
import { DATOS_GA, DATOS_META, LECTOR } from '@/lib/lector/producto';
import type { EstadoCompra } from '@/lib/lector/reglas';
import { COOKIE_COMPRA, consultarCompra, referencia } from '@/lib/lector/venta';
import { url } from '@/lib/sitio';

export const metadata: Metadata = { title: `Descarga ${LECTOR.nombre}`, robots: { index: false, follow: false } };

const MENSAJES: Record<Exclude<EstadoCompra, 'lista'> | 'error', { titulo: string; texto: string }> = {
  pendiente: { titulo: 'Tu pago aún no se confirma', texto: 'Espera un momento y recarga esta página. Cuando se confirme, aquí aparecerá la descarga.' },
  reembolsada: { titulo: 'Esta compra fue reembolsada', texto: 'Por eso la descarga ya no está disponible.' },
  vencida: { titulo: 'Tu enlace de descarga venció', texto: `Funciona durante ${LECTOR.diasDescarga} días. Escríbenos desde el correo con el que compraste y te ayudamos.` },
  invalida: { titulo: 'No encontramos tu compra', texto: 'Abre esta página desde el enlace que te mandamos por correo.' },
  error: { titulo: 'No pudimos revisar tu compra', texto: 'Tu pago no se pierde. Recarga esta página en unos minutos o usa el enlace que te mandamos por correo.' },
};

export default async function GraciasPage({ searchParams }: PageProps<'/lector-xml/gracias'>) {
  const id = (await cookies()).get(COOKIE_COMPRA)?.value;
  const { error } = await searchParams;
  let estado: EstadoCompra | 'error' = 'error';
  let correo: string | undefined;
  try {
    ({ estado, correo } = await consultarCompra(id));
  } catch (e) {
    console.error('[lector] No se pudo consultar la compra', e);
  }

  if (estado !== 'lista' || !id) {
    const { titulo, texto } = MENSAJES[estado === 'lista' ? 'invalida' : estado];
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-semibold text-text">{titulo}</h1>
        <p className="mt-3 text-text-soft">{texto}</p>
        <p className="mt-6 text-sm text-text-soft">
          ¿Necesitas ayuda? Escribe a{' '}
          <a href={`mailto:${LECTOR.soporte}`} className="text-brand-ink underline underline-offset-2">{LECTOR.soporte}</a>.
        </p>
        <Link href={LECTOR.ruta} className="mt-6 inline-block font-medium text-brand-ink underline underline-offset-4">
          Volver a {LECTOR.nombre}
        </Link>
      </main>
    );
  }

  const compra = referencia(id);
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <MedirEvento
        ga="purchase"
        meta="Purchase"
        datosGa={{ ...DATOS_GA, transaction_id: compra }}
        datosMeta={{ ...DATOS_META, order_id: compra }}
        clave={compra}
      />
      <h1 className="text-3xl font-semibold text-text sm:text-4xl">Listo, ya es tuyo</h1>
      <p className="mt-3 text-lg text-text-soft">
        Descarga {LECTOR.nombre} en tu computadora con Windows.
        {correo && <> También mandamos el enlace a <strong className="font-semibold text-text">{correo}</strong>.</>}
      </p>
      {error === 'descarga' && (
        <p role="alert" className="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">
          La descarga falló. Intenta de nuevo en unos minutos; tu compra sigue vigente.
        </p>
      )}
      <a
        href={url(`${LECTOR.ruta}/descargar`)}
        data-evento="descargar_lector"
        data-ubicacion="gracias"
        className="mt-7 inline-block rounded-full bg-cta px-7 py-3.5 font-semibold text-on-cta shadow-sm hover:bg-cta-hover"
      >
        Descargar para Windows
      </a>

      <h2 className="mt-12 text-xl font-semibold text-text">Cómo abrirlo la primera vez</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-text-soft">
        <li>Abre el archivo NoudLector.exe. No necesita instalación.</li>
        <li>Si Windows muestra una advertencia, elige «Más información» y luego «Ejecutar de todas formas».</li>
        <li>Selecciona tus XML, una carpeta o un ZIP.</li>
      </ol>
      <p className="mt-8 text-sm text-text-soft">
        Puedes volver a descargarlo durante {LECTOR.diasDescarga} días. Para ayuda o factura, escribe a{' '}
        <a href={`mailto:${LECTOR.soporte}`} className="text-brand-ink underline underline-offset-2">{LECTOR.soporte}</a>.
      </p>
    </main>
  );
}
