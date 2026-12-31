import type { Metadata } from 'next';
import Image, { type StaticImageData } from 'next/image';
import { notFound } from 'next/navigation';
import { FileSpreadsheet, Link2, ListChecks, ShieldCheck } from 'lucide-react';
import ingresosClaro from '@/assets/lector/ingresos-claro.webp';
import relacionesClaro from '@/assets/lector/relaciones-claro.webp';
import relacionesOscuro from '@/assets/lector/relaciones-oscuro.webp';
import { JsonLd } from '@/components/JsonLd';
import { MigasDePan } from '@/components/MigasDePan';
import { TarjetaNoud } from '@/components/TarjetaNoud';
import { BotonComprar } from '@/components/lector/BotonComprar';
import { MedirEvento } from '@/components/lector/MedirEvento';
import { DATOS_GA, DATOS_META, LECTOR, VENTA_VISIBLE } from '@/lib/lector/producto';
import { leerUtm } from '@/lib/lector/reglas';
import { ventaLista } from '@/lib/lector/venta';
import { url } from '@/lib/sitio';

export const metadata: Metadata = {
  title: 'Lector de XML del SAT a Excel para Windows',
  description:
    'Convierte tus XML de CFDI en un Excel ordenado: ingresos, egresos, nómina, pagos, Carta Porte y relaciones entre facturas. Programa para Windows, sin internet. $49 en un solo pago.',
  alternates: { canonical: url(LECTOR.ruta) },
};

const VENTAJAS = [
  {
    icono: ListChecks,
    titulo: 'Tú eliges qué sale',
    texto: 'Marca las hojas y las columnas que necesitas, con vista previa antes de guardar.',
  },
  {
    icono: Link2,
    titulo: 'Facturas con sus pagos',
    texto: 'La hoja de relaciones pone debajo de cada factura sus pagos y notas de crédito, con el saldo que queda.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Tus XML no salen de tu equipo',
    texto: 'Trabaja sin internet: no sube archivos ni pide tu contraseña del SAT.',
  },
  {
    icono: FileSpreadsheet,
    titulo: 'Excel o CSV',
    texto: 'Abre XML sueltos, carpetas completas o un ZIP y guarda el resultado listo para filtrar.',
  },
];

const PREGUNTAS = [
  {
    pregunta: '¿Qué necesito para usarlo?',
    respuesta: 'Una computadora con Windows 10 u 11 y Microsoft Edge WebView2, que Windows 11 ya incluye y casi todos los equipos con Windows 10 también. No funciona en Mac ni en celular, pero puedes comprarlo desde tu celular: te mandamos el enlace por correo para abrirlo en tu computadora.',
  },
  {
    pregunta: '¿Es una suscripción?',
    respuesta: `No. Pagas $${LECTOR.precio} una sola vez, con IVA incluido.`,
  },
  {
    pregunta: 'Windows me muestra una advertencia al abrirlo, ¿es normal?',
    respuesta: 'Sí. Windows avisa cuando un programa es nuevo y todavía no tiene firma digital. Elige «Más información» y luego «Ejecutar de todas formas».',
  },
  {
    pregunta: '¿Qué XML no lee?',
    respuesta: 'Los CFDI versión 3.3, salvo los de nómina, y los de traslado que no traen Carta Porte. El programa los lista aparte con el motivo. Un XML tampoco dice si la factura fue cancelada, así que eso debes revisarlo en el SAT.',
  },
  {
    pregunta: '¿Puedo pedir factura?',
    respuesta: `Sí. Escribe a ${LECTOR.soporte} con tu constancia de situación fiscal y el correo con el que compraste.`,
  },
];

function Captura({ src, alt, className = '', prioridad }: { src: StaticImageData; alt: string; className?: string; prioridad?: boolean }) {
  return (
    <Image
      src={src}
      alt={alt}
      preload={prioridad}
      sizes="(min-width: 1024px) 992px, 200vw"
      // En el celular se recorta para que el texto de la captura se pueda leer.
      className={`h-72 w-full rounded-2xl border border-border-strong object-cover object-left-top shadow-lg sm:h-auto ${className}`}
    />
  );
}

export default async function LectorPage({ searchParams }: PageProps<'/lector-xml'>) {
  const consulta = await searchParams;
  if (!VENTA_VISIBLE) notFound();
  const disponible = ventaLista();
  const utm = leerUtm((clave) => consulta[clave]);
  const accion = url(`${LECTOR.ruta}/pagar`);

  const compra = (ubicacion: string) =>
    disponible ? (
      <BotonComprar accion={accion} utm={utm} ubicacion={ubicacion} />
    ) : (
      <p className="inline-block rounded-full border border-border-strong px-7 py-3.5 font-semibold text-text-soft">Muy pronto</p>
    );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      {disponible && (
        <>
          <MedirEvento ga="view_item" meta="ViewContent" datosGa={DATOS_GA} datosMeta={DATOS_META} />
          <JsonLd
            datos={{
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: LECTOR.nombre,
              url: url(LECTOR.ruta),
              operatingSystem: 'Windows 10, Windows 11',
              applicationCategory: 'BusinessApplication',
              offers: { '@type': 'Offer', price: LECTOR.precio, priceCurrency: LECTOR.moneda },
            }}
          />
        </>
      )}
      <MigasDePan migas={[{ nombre: 'Lector de XML' }]} />

      <section className="mt-6 max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight text-text sm:text-5xl">Pasa tus XML del SAT a Excel</h1>
        <p className="mt-4 text-lg text-text-soft">
          {LECTOR.nombre} lee tus facturas, nómina y pagos, y te entrega un Excel ordenado con las columnas que tú
          elijas. Es un programa para Windows que funciona sin internet.
        </p>
        {consulta.error === 'pago' && (
          <p role="alert" className="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">
            No pudimos abrir el pago y no se hizo ningún cargo. Intenta de nuevo en unos minutos.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          {compra('portada')}
          <p className="text-sm text-text-soft">
            <span className="font-semibold text-text">${LECTOR.precio} MXN, IVA incluido.</span>
            <br />
            Un solo pago, sin suscripción.
          </p>
        </div>
      </section>

      <div className="mt-10">
        <Captura src={relacionesClaro} alt="Noud Lector con la hoja de relaciones: cada factura y debajo sus pagos" className="dark:hidden" prioridad />
        <Captura src={relacionesOscuro} alt="Noud Lector con la hoja de relaciones: cada factura y debajo sus pagos" className="hidden dark:block" />
      </div>

      <section className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {VENTAJAS.map(({ icono: Icono, titulo, texto }) => (
          <div key={titulo} className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand-ink">
              <Icono size={20} aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-text">{titulo}</h2>
              <p className="mt-1 text-text-soft">{texto}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-semibold text-text">Escoge la información de cada hoja</h2>
        <p className="mt-2 max-w-3xl text-text-soft">
          Ingresos, egresos, nómina, pagos, relaciones y conceptos, con impuestos por tasa, retenciones, método de pago
          y saldo. Si mueves mercancía, la hoja de Carta Porte trae cada viaje con su origen, destino, carga, placas y
          operador, y otra detalla las mercancías.
        </p>
        <div className="mt-6">
          <Captura src={ingresosClaro} alt="Selección de columnas de la hoja de ingresos en Noud Lector" />
        </div>
        <a
          href={url('/lector/ejemplo-noud-lector.xlsx')}
          download
          data-evento="descargar_ejemplo_lector"
          data-ubicacion="lector-xml"
          className="mt-5 inline-block font-medium text-brand-ink underline underline-offset-4"
        >
          Descargar un Excel de ejemplo
        </a>
      </section>

      <section className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold text-text">Preguntas frecuentes</h2>
        <div className="mt-4 divide-y divide-border-strong border-y border-border-strong">
          {PREGUNTAS.map(({ pregunta, respuesta }) => (
            <details key={pregunta} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-text [&::-webkit-details-marker]:hidden">
                {pregunta}
                <span aria-hidden className="text-text-soft transition group-open:rotate-180">▾</span>
              </summary>
              <p className="mt-2 text-text-soft">{respuesta}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-14 flex flex-col items-start justify-between gap-5 rounded-2xl border border-border-strong bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-2xl font-semibold text-text">{LECTOR.nombre}</h2>
          <p className="mt-1 text-text-soft">
            ${LECTOR.precio} MXN con IVA incluido. Pagas con tarjeta en Stripe y descargas al terminar.
          </p>
        </div>
        {compra('cierre')}
      </section>

      <TarjetaNoud
        titulo="¿Llevas esto cada mes?"
        texto="Noud XML clasifica tus CFDI en línea y arma cuentas por pagar y cobrar, DIOT y pagos provisionales."
        campana="lector-xml"
        ubicacion="bajo-lector"
      />
    </main>
  );
}
