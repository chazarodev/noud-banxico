import type { Metadata } from 'next';
import Link from 'next/link';
import { CalculadoraDeclaracion } from '@/components/CalculadoraDeclaracion';
import { JsonLd } from '@/components/JsonLd';
import { TarjetaNoud } from '@/components/TarjetaNoud';
import { TABLA_RESICO_MENSUAL, TIPOS_PLATAFORMA } from '@/lib/fiscal/declaracion-mensual';
import { url } from '@/lib/sitio';

const RUTA = '/calculadora-declaracion-mensual';

export const metadata: Metadata = {
  title: 'Calculadora de declaración mensual 2026: RESICO y plataformas (Uber, Airbnb)',
  description:
    'Calcula cuánto ISR e IVA pagas el día 17 si estás en RESICO o trabajas con Uber, DiDi, Rappi, Airbnb o Mercado Libre. Con las retenciones de 2026 y la opción de pago definitivo.',
  alternates: { canonical: url(RUTA) },
};

const pesos = (n: number) => n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const FAQ: [string, string][] = [
  [
    '¿Cuánto pago de ISR al mes en RESICO?',
    'De 1 % a 2.5 % de lo que cobraste en el mes, sin IVA y sin restar gastos. La tasa depende de cuánto cobraste ese mes. Si una empresa te retuvo 1.25 %, lo restas de tu pago.',
  ],
  [
    '¿Cuánto me retienen Uber, DiDi o Rappi?',
    'En 2026, 2.1 % de ISR sobre tus ingresos sin IVA y la mitad del IVA (8 % de tus ingresos). Si no le diste tu RFC a la plataforma, te retiene 20 % de ISR y todo el IVA.',
  ],
  [
    '¿Cuánto retienen Airbnb y Mercado Libre en 2026?',
    'Airbnb y otras de hospedaje retienen 4 % de ISR. Mercado Libre, Amazon y otras de venta de productos o servicios retienen 2.5 % (subió de 1 % en 2026). En todos los casos, también la mitad del IVA.',
  ],
  [
    '¿Qué es el pago definitivo en plataformas digitales?',
    'Si tus ingresos por plataformas del año anterior no pasaron de 300 mil pesos y fuera de ellas solo tienes sueldos o intereses, puedes considerar las retenciones de la plataforma como tu impuesto final por esos ingresos. A cambio, no deduces gastos ni acreditas el IVA de tus compras.',
  ],
  [
    '¿Puedo estar en RESICO si también tengo un sueldo?',
    'Sí, siempre que la suma de tus ingresos del año, incluidos sueldos e intereses, no pase de 3.5 millones de pesos.',
  ],
  ['¿Cuándo se presenta la declaración mensual?', 'A más tardar el día 17 del mes siguiente al que cobraste.'],
];

export default function DeclaracionMensualPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <JsonLd
        datos={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }}
      />

      <h1 className="text-3xl font-semibold text-text">Calculadora de declaración mensual 2026</h1>
      <p className="mt-2 max-w-3xl text-text-soft">
        Para quienes están en RESICO o cobran a través de apps como Uber, DiDi, Rappi, Airbnb o Mercado Libre: cuánto
        ISR e IVA te toca pagar el día 17, descontando lo que ya te retuvieron.
      </p>

      <CalculadoraDeclaracion />

      <TarjetaNoud
        titulo="¿Muchas facturas en el mes?"
        texto="Noud XML arma este cálculo con tus XML: ingresos, gastos, IVA trasladado y acreditable, y retenciones, listo para declarar."
        campana="declaracion-mensual"
        ubicacion="bajo-calculadora"
      />

      <section className="mt-12 max-w-3xl space-y-4 text-text-soft">
        <h2 className="text-xl font-semibold text-text">¿En qué régimen me doy de alta?</h2>
        <div className="space-y-3">
          <p>
            <span className="font-medium text-text">Trabajas por tu cuenta, rentas un inmueble o vendes directamente.</span>{' '}
            Si tus ingresos del año no pasan de 3.5 millones de pesos, el RESICO suele ser lo más sencillo: pagas de 1 %
            a 2.5 % sobre lo que cobras, sin calcular deducciones.
          </p>
          <p>
            <span className="font-medium text-text">Manejas para Uber o DiDi, repartes con Rappi, rentas en Airbnb o vendes en Mercado Libre.</span>{' '}
            Esos ingresos van en el régimen de plataformas tecnológicas, no en RESICO. La plataforma te retiene el ISR y
            parte del IVA y los entrega al SAT por ti.
          </p>
          <p>
            <span className="font-medium text-text">Además tienes un empleo.</span> Tu patrón ya retiene el ISR de tu
            sueldo. Tus ingresos extra se declaran aparte, en el régimen que les corresponde, y todo se junta en tu
            declaración anual.
          </p>
          <p>
            <span className="font-medium text-text">Te pagan por transferencia y no estás dado de alta.</span> Esos
            ingresos también causan impuestos.{' '}
            <Link href="/calculadora-iva-retenciones" className="text-brand-ink underline underline-offset-2">
              Aquí explicamos cómo regularizarte
            </Link>
            .
          </p>
        </div>

        <h2 className="pt-4 text-xl font-semibold text-text">Tabla mensual de RESICO 2026</h2>
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text">
              <th className="py-1.5 font-medium">Lo que cobraste en el mes, hasta</th>
              <th className="py-1.5 text-right font-medium">Tasa de ISR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {TABLA_RESICO_MENSUAL.map((r) => (
              <tr key={r.hasta}>
                <td className="py-1.5 tabular-nums">${pesos(r.hasta)}</td>
                <td className="py-1.5 text-right tabular-nums">{r.tasa} %</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="pt-4 text-xl font-semibold text-text">Retenciones de plataformas 2026</h2>
        <table className="w-full max-w-xl text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text">
              <th className="py-1.5 font-medium">Actividad</th>
              <th className="py-1.5 text-right font-medium">ISR</th>
              <th className="py-1.5 text-right font-medium">IVA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {TIPOS_PLATAFORMA.map((t) => (
              <tr key={t.valor}>
                <td className="py-1.5">
                  {t.texto}
                  <span className="block text-xs">{t.ejemplos}</span>
                </td>
                <td className="py-1.5 text-right tabular-nums">{t.tasaIsr} %</td>
                <td className="py-1.5 text-right tabular-nums">50 %</td>
              </tr>
            ))}
            <tr>
              <td className="py-1.5">Si no le diste tu RFC a la plataforma</td>
              <td className="py-1.5 text-right tabular-nums">20 %</td>
              <td className="py-1.5 text-right tabular-nums">100 %</td>
            </tr>
          </tbody>
        </table>
        <p className="text-xs">
          Fundamento: arts. 113-A, 113-B y 113-E de la Ley del ISR; art. 25 de la Ley de Ingresos de la Federación 2026;
          arts. 18-J, 18-L y 18-M de la Ley del IVA. La retención de IVA es un porcentaje del IVA cobrado.
        </p>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-semibold text-text">Preguntas frecuentes</h2>
        <div className="mt-4 divide-y divide-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="cursor-pointer list-none font-medium text-text">
                {q}
                <span className="float-right text-text-soft group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-text-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-10 text-xs text-text-soft">
        Cálculo informativo para personas físicas residentes en México con las reglas vigentes en 2026. No cubre el
        régimen general de actividades empresariales y profesionales ni arrendamiento fuera de RESICO, que se calculan
        con ingresos y deducciones acumulados del año. Valida tu caso con un contador.
      </p>
    </main>
  );
}