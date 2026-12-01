'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  calcularPlataformas,
  calcularResico,
  TASA_ISR_SIN_RFC,
  TIPOS_PLATAFORMA,
  TOPE_PAGO_DEFINITIVO,
  type TasaIva,
  type TipoPlataforma,
  type TipoResico,
} from '@/lib/fiscal/declaracion-mensual';
import { AccionesResultado } from '@/components/AccionesResultado';
import { Input } from '@/components/ui/Input';
import { Segmentado } from '@/components/ui/Segmentado';
import { Ayuda } from '@/components/ui/Tooltip';

type Regimen = 'resico' | 'plataformas';

const pesos = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const num = (t: string) => Number(t.replace(/[^\d.]/g, '')) || 0;

function Renglon({ k, v, fuerte }: { k: string; v: string; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 ${fuerte ? 'font-semibold' : ''}`}>
      <dt className={fuerte ? 'text-text' : 'text-text-soft'}>{k}</dt>
      <dd className="tabular-nums text-text">{v}</dd>
    </div>
  );
}

function Respuesta({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle: ReactNode }) {
  return (
    <div className="rounded-2xl bg-brand-light p-4 sm:p-5">
      <p className="text-sm font-medium text-brand-ink">{etiqueta}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums text-text">{valor}</p>
      <div className="mt-1 text-sm text-text-soft">{detalle}</div>
      <AccionesResultado
        ruta="/calculadora-declaracion-mensual"
        texto="Calcula tu declaración mensual si estás en RESICO o trabajas en Uber, DiDi, Airbnb o Mercado Libre:"
        campana="declaracion-mensual"
        ubicacion="declaracion"
        atajos={[
          { href: '/calculadora-iva-retenciones', etiqueta: 'Cuánto facturar' },
          { href: '/calculadora-actualizacion-recargos', etiqueta: 'Recargos si pagas tarde' },
        ]}
      />
      <p className="mt-3 text-xs text-text-soft">
        Estimado informativo con las reglas de 2026. Valida tu caso con tu contador antes de presentar tu declaración.
      </p>
    </div>
  );
}

export function CalculadoraDeclaracion() {
  const [regimen, setRegimen] = useState<Regimen>('resico');

  // RESICO
  const [ingresos, setIngresos] = useState('20000');
  const [aEmpresas, setAEmpresas] = useState('0');
  const [tipo, setTipo] = useState<TipoResico>('servicios');
  const [tasaIva, setTasaIva] = useState<TasaIva>(16);
  const [ivaGastos, setIvaGastos] = useState('0');

  // Plataformas
  const [porTipo, setPorTipo] = useState<Record<TipoPlataforma, string>>({ transporte: '15000', hospedaje: '0', ventas: '0' });
  const [conRfc, setConRfc] = useState(true);
  // En las apps, lo que ve el conductor o vendedor casi siempre ya incluye IVA.
  const [incluyenIva, setIncluyenIva] = useState(true);
  const sinIva = (t: string) => (incluyenIva ? Math.round((num(t) / 1.16) * 100) / 100 : num(t));
  const [definitivo, setDefinitivo] = useState(false);
  const [ivaGastosP, setIvaGastosP] = useState('0');

  const rr = useMemo(
    () =>
      regimen === 'resico'
        ? calcularResico({ ingresos: num(ingresos), aEmpresas: num(aEmpresas), tipo, tasaIva, ivaGastos: num(ivaGastos) })
        : null,
    [regimen, ingresos, aEmpresas, tipo, tasaIva, ivaGastos],
  );
  const rp = useMemo(
    () =>
      regimen === 'plataformas'
        ? calcularPlataformas({
            ingresos: { transporte: sinIva(porTipo.transporte), hospedaje: sinIva(porTipo.hospedaje), ventas: sinIva(porTipo.ventas) },
            conRfc,
            definitivo,
            ivaGastos: num(ivaGastosP),
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sinIva depende solo de incluyenIva
    [regimen, porTipo, conRfc, definitivo, ivaGastosP, incluyenIva],
  );

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <Segmentado
        label="¿Cómo obtienes tus ingresos?"
        modo="fila"
        value={regimen}
        onChange={setRegimen}
        options={[
          { value: 'resico', label: 'RESICO' },
          { value: 'plataformas', label: 'Apps y plataformas' },
        ]}
      />

      {regimen === 'resico' ? (
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <Input
              label="Lo que cobraste en el mes (sin IVA)"
              prefijo="$"
              inputMode="decimal"
              value={ingresos}
              onChange={(e) => setIngresos(e.target.value)}
              ayuda="Solo lo efectivamente cobrado, no lo facturado pendiente de pago."
            />
            <Input
              label="De eso, ¿cuánto le cobraste a empresas?"
              prefijo="$"
              inputMode="decimal"
              value={aEmpresas}
              onChange={(e) => setAEmpresas(e.target.value)}
              extra={<Ayuda texto="Las personas morales te retienen 1.25 % de ISR y, en servicios y rentas, dos terceras partes del IVA." />}
            />
            <Segmentado
              label="¿Qué haces?"
              modo="fila"
              value={tipo}
              onChange={setTipo}
              options={[
                { value: 'servicios', label: 'Servicios o rentas' },
                { value: 'ventas', label: 'Venta de productos' },
              ]}
            />
            <Segmentado
              label="IVA que cobras"
              modo="fila"
              value={String(tasaIva) as '16' | '8' | '0'}
              onChange={(v) => setTasaIva(Number(v) as TasaIva)}
              options={[
                { value: '16', label: '16 %' },
                { value: '8', label: '8 % frontera' },
                { value: '0', label: 'Sin IVA' },
              ]}
            />
            <Input
              label="IVA de tus gastos del mes"
              prefijo="$"
              inputMode="decimal"
              value={ivaGastos}
              onChange={(e) => setIvaGastos(e.target.value)}
              extra={<Ayuda texto="El IVA de las facturas de gastos de tu actividad que pagaste en el mes (IVA acreditable)." />}
            />
          </div>

          <div aria-live="polite">
            {rr && rr.tasaIsr !== null ? (
              <>
                <Respuesta
                  etiqueta="Pagarías a más tardar el día 17"
                  valor={pesos(rr.isrAPagar + rr.ivaAPagar)}
                  detalle={
                    <>
                      ISR {pesos(rr.isrAPagar)} · IVA {pesos(rr.ivaAPagar)}
                      {rr.saldoIva > 0 && ` · te queda IVA a favor de ${pesos(rr.saldoIva)}`}
                    </>
                  }
                />
                <dl className="mt-4 divide-y divide-border text-sm">
                  <Renglon k={`ISR RESICO (${rr.tasaIsr} % de ${pesos(num(ingresos))})`} v={pesos(rr.isrCausado)} />
                  <Renglon k="(−) ISR que te retuvieron" v={pesos(rr.isrRetenido)} />
                  <Renglon k="(=) ISR a pagar" v={pesos(rr.isrAPagar)} fuerte />
                  <Renglon k="IVA que cobraste" v={pesos(rr.ivaCobrado)} />
                  <Renglon k="(−) IVA que te retuvieron" v={pesos(rr.ivaRetenido)} />
                  <Renglon k="(−) IVA de tus gastos" v={pesos(num(ivaGastos))} />
                  <Renglon k="(=) IVA a pagar" v={pesos(rr.ivaAPagar)} fuerte />
                </dl>
                {rr.isrRetenido > rr.isrCausado && (
                  <p className="mt-2 text-xs text-text-soft">
                    Te retuvieron más ISR del que causaste este mes; la diferencia no se paga y se revisa en tu
                    declaración anual.
                  </p>
                )}
              </>
            ) : rr ? (
              <p className="rounded-xl bg-warning-soft p-4 text-sm text-text">
                Tus ingresos del mes rebasan la tabla mensual de RESICO. Si en el año pasas de 3.5 millones de pesos,
                dejas de tributar en RESICO: revisa tu caso con tu contador.
              </p>
            ) : (
              <p className="text-sm text-text-soft">Escribe lo que cobraste en el mes para ver el cálculo.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <Segmentado
              label="¿Tus cantidades ya incluyen IVA?"
              modo="fila"
              value={incluyenIva ? 'si' : 'no'}
              onChange={(v) => setIncluyenIva(v === 'si')}
              options={[
                { value: 'si', label: 'Sí, incluyen IVA' },
                { value: 'no', label: 'No, son sin IVA' },
              ]}
            />
            <p className="-mt-2 text-xs text-text-soft">
              Lo que muestra la app como ganancias o ventas del mes casi siempre ya incluye IVA. Si no estás seguro,
              revisa tu constancia mensual de retenciones.
            </p>
            {TIPOS_PLATAFORMA.map((t) => (
              <Input
                key={t.valor}
                label={`${t.texto} (${incluyenIva ? 'con' : 'sin'} IVA)`}
                prefijo="$"
                inputMode="decimal"
                value={porTipo[t.valor]}
                onChange={(e) => setPorTipo((p) => ({ ...p, [t.valor]: e.target.value }))}
                ayuda={`${t.ejemplos} · retención de ISR ${t.tasaIsr} %`}
              />
            ))}
            <Segmentado
              label="¿Diste tu RFC a la plataforma?"
              modo="fila"
              value={conRfc ? 'si' : 'no'}
              onChange={(v) => setConRfc(v === 'si')}
              options={[
                { value: 'si', label: 'Sí' },
                { value: 'no', label: 'No' },
              ]}
            />
            <div className="space-y-2">
              <Segmentado
                label="¿Elegiste el pago definitivo?"
                modo="fila"
                value={definitivo ? 'si' : 'no'}
                onChange={(v) => setDefinitivo(v === 'si')}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'si', label: 'Sí' },
                ]}
              />
              <p className="text-xs text-text-soft">
                Puedes elegirlo si tus ingresos por plataformas del año anterior no pasaron de{' '}
                {pesos(TOPE_PAGO_DEFINITIVO)} y, además, solo tienes sueldos o intereses. Las retenciones quedan como
                tu impuesto, pero no deduces gastos ni acreditas IVA.
              </p>
            </div>
            {!definitivo && (
              <Input
                label="IVA de tus gastos del mes"
                prefijo="$"
                inputMode="decimal"
                value={ivaGastosP}
                onChange={(e) => setIvaGastosP(e.target.value)}
                extra={<Ayuda texto="Por ejemplo, el IVA de la gasolina o del mantenimiento del auto, con factura a tu RFC." />}
              />
            )}
          </div>

          <div aria-live="polite">
            {rp ? (
              <>
                {rp.definitivo ? (
                  <Respuesta
                    etiqueta="Te queda por pagar"
                    valor={pesos(0)}
                    detalle={`Con el pago definitivo, lo que te retiene la plataforma (ISR ${pesos(rp.retIsr)} e IVA ${pesos(rp.retIva)}) ya es tu impuesto por estos ingresos.`}
                  />
                ) : (
                  <Respuesta
                    etiqueta="IVA a pagar a más tardar el día 17"
                    valor={pesos(rp.ivaAPagar)}
                    detalle={
                      <>
                        {rp.saldoIva > 0 && <>IVA a favor de {pesos(rp.saldoIva)}. </>}
                        El ISR que te retuvo la plataforma ({pesos(rp.retIsr)}) es un pago provisional: tu ISR del mes se
                        calcula con tus ingresos y gastos acumulados del año.
                      </>
                    }
                  />
                )}
                {!conRfc && (
                  <p className="mt-3 rounded-xl bg-warning-soft p-3 text-sm text-text">
                    Sin RFC te retienen {TASA_ISR_SIN_RFC} % de ISR y todo el IVA, y no puedes elegir el pago definitivo.
                    Dar tu RFC a la plataforma reduce mucho las retenciones.
                  </p>
                )}
                <dl className="mt-4 divide-y divide-border text-sm">
                  <Renglon k="Ingresos del mes (sin IVA)" v={pesos(rp.ingresos)} />
                  <Renglon k="(+) IVA 16 % que cobra la plataforma por ti" v={pesos(rp.ivaCobrado)} />
                  {rp.porTipo
                    .filter((t) => t.ingresos > 0)
                    .map((t) => (
                      <Renglon
                        key={t.valor}
                        k={`(−) ISR retenido ${t.tasaIsr} % · ${TIPOS_PLATAFORMA.find((x) => x.valor === t.valor)!.texto.toLowerCase()}`}
                        v={pesos(t.retIsr)}
                      />
                    ))}
                  <Renglon k={`(−) IVA retenido ${conRfc ? '50 %' : '100 %'}`} v={pesos(rp.retIva)} />
                  <Renglon k="(=) Te deposita la plataforma (antes de comisiones)" v={pesos(rp.deposito)} fuerte />
                  {!rp.definitivo && (
                    <>
                      <Renglon k="IVA cobrado − IVA retenido − IVA de gastos" v={pesos(rp.ivaAPagar - rp.saldoIva)} />
                      <Renglon k="(=) IVA a pagar" v={pesos(rp.ivaAPagar)} fuerte />
                    </>
                  )}
                </dl>
              </>
            ) : (
              <p className="text-sm text-text-soft">Escribe lo que cobraste en alguna plataforma para ver el cálculo.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}