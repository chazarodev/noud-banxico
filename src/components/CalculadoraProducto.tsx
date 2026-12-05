'use client';

import { useMemo, useState } from 'react';
import { AccionesResultado } from '@/components/AccionesResultado';
import { GraficaLineas } from '@/components/graficas/GraficaLineas';
import { mesLargo } from '@/components/graficas/formato';
import { Input } from '@/components/ui/Input';
import { Segmentado } from '@/components/ui/Segmentado';
import { Select } from '@/components/ui/Select';
import { ANIO_META, META_BANXICO, calcular, type PuntoMes } from '@/lib/inflacion-producto';

const pesos = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const pct = (n: number) => `${n.toLocaleString('es-MX', { maximumFractionDigits: 2 })} %`;
const num = (t: string) => Number(t.replace(/[^\d.]/g, '')) || 0;

function Tarjeta({ etiqueta, valor, detalle, color }: { etiqueta: string; valor: string; detalle: string; color: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4" style={{ borderTop: `6px solid ${color}` }}>
      <p className="text-sm text-text-soft">{etiqueta}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-text">{valor}</p>
      <p className="mt-1 text-xs text-text-soft">{detalle}</p>
    </div>
  );
}

export function CalculadoraProducto({ indice }: { indice: PuntoMes[] }) {
  const anioFin = Number(indice.at(-1)!.mes.slice(0, 4));
  const anios = useMemo(
    () => [...new Set(indice.map((p) => Number(p.mes.slice(0, 4))))].filter((a) => a < anioFin).sort((a, b) => b - a),
    [indice, anioFin],
  );

  const [producto, setProducto] = useState('Gansito');
  const [anio, setAnio] = useState(2005);
  const [precioInicial, setPrecioInicial] = useState('5');
  const [precioHoy, setPrecioHoy] = useState('18');
  const [cambioTamano, setCambioTamano] = useState(false);
  const [gramosInicial, setGramosInicial] = useState('');
  const [gramosHoy, setGramosHoy] = useState('');

  const r = useMemo(
    () =>
      calcular(
        {
          precioInicial: num(precioInicial),
          precioHoy: num(precioHoy),
          anio,
          gramosInicial: cambioTamano ? num(gramosInicial) : undefined,
          gramosHoy: cambioTamano ? num(gramosHoy) : undefined,
        },
        indice,
      ),
    [precioInicial, precioHoy, anio, cambioTamano, gramosInicial, gramosHoy, indice],
  );

  const nombre = producto.trim() || 'tu producto';

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,20rem)_1fr]">
        <div className="space-y-4">
          <Input label="Producto" value={producto} onChange={(e) => setProducto(e.target.value)} maxLength={40} />
          <Select
            label="¿En qué año lo compraste?"
            value={anio}
            onChange={setAnio}
            options={anios.map((a) => ({ value: a, label: String(a) }))}
          />
          <Input
            label={`Precio en ${anio}`}
            prefijo="$"
            inputMode="decimal"
            value={precioInicial}
            onChange={(e) => setPrecioInicial(e.target.value)}
          />
          <Input
            label="Precio hoy"
            prefijo="$"
            inputMode="decimal"
            value={precioHoy}
            onChange={(e) => setPrecioHoy(e.target.value)}
            ayuda="Los precios que aparecen al abrir la página son un ejemplo: escribe los que recuerdes."
          />
          <Segmentado
            label="¿Cambió el tamaño del empaque?"
            modo="fila"
            value={cambioTamano ? 'si' : 'no'}
            onChange={(v) => setCambioTamano(v === 'si')}
            options={[
              { value: 'no', label: 'No' },
              { value: 'si', label: 'Sí, cambió' },
            ]}
          />
          {cambioTamano && (
            <div className="grid grid-cols-2 gap-3">
              <Input label={`Gramos en ${anio}`} inputMode="decimal" value={gramosInicial} onChange={(e) => setGramosInicial(e.target.value)} />
              <Input label="Gramos hoy" inputMode="decimal" value={gramosHoy} onChange={(e) => setGramosHoy(e.target.value)} />
            </div>
          )}
        </div>

        <div aria-live="polite" className="min-w-0">
          {r ? (
            <>
              <div className="rounded-2xl bg-brand-light p-4 sm:p-5">
                <p className="text-sm font-medium text-brand-ink">
                  Si la inflación se hubiera quedado en la meta de Banxico ({META_BANXICO} % al año), {nombre} costaría
                </p>
                <p className="mt-1 text-4xl font-bold tabular-nums text-text">{pesos(r.conMeta)}</p>
                <p className="mt-1 text-sm text-text-soft">
                  En lugar de {pesos(num(precioHoy))}. Subió {pct(r.acumulada)} en {r.anios} años: {pct(r.tasaAnual)} al año
                  en promedio, como un interés compuesto.
                </p>
                <AccionesResultado
                  ruta="/inflacion-de-tu-producto"
                  texto={`Mi ${nombre} costaba ${pesos(num(precioInicial))} en ${anio} y hoy ${pesos(num(precioHoy))}. Con la meta de inflación de Banxico costaría ${pesos(r.conMeta)}. Calcula el tuyo:`}
                  campana="inflacion-producto"
                  ubicacion="inflacion-producto"
                  atajos={[
                    { href: '/inflacion', etiqueta: 'La inflación hoy' },
                    { href: '/tablero', etiqueta: 'La economía hoy' },
                  ]}
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Tarjeta
                  etiqueta={`Tu ${nombre}`}
                  valor={pct(r.tasaAnual)}
                  detalle={`Al año en promedio. De ${pesos(num(precioInicial))} a ${pesos(num(precioHoy))}`}
                  color="var(--serie-2)"
                />
                <Tarjeta
                  etiqueta="Con la meta de Banxico"
                  valor={pesos(r.conMeta)}
                  detalle={`3 % al año; con 4 %, el tope del rango: ${pesos(r.conMetaAlta)}`}
                  color="var(--serie-1)"
                />
                <Tarjeta
                  etiqueta="Con la inflación oficial (INPC)"
                  valor={pesos(r.conInpc)}
                  detalle={`${pct(r.inflacionInpcAnual)} al año, hasta ${mesLargo(r.mesInpc)}`}
                  color="var(--serie-3)"
                />
              </div>

              <p className="mt-3 text-sm text-text-soft">
                {num(precioHoy) > r.conInpc
                  ? `${nombre} subió más que la inflación general: además de la pérdida de poder de compra, se encareció por sus propios costos (insumos, empaque, distribución).`
                  : `${nombre} subió menos que la inflación general: en términos reales, hoy es más barato que en ${anio}.`}
              </p>

              {r.reduflacion && (
                <div className="mt-4 rounded-xl border border-border p-4 text-sm">
                  <p className="font-semibold text-text">
                    Reduflación: el empaque {r.reduflacion.cambioTamano < 0 ? 'se redujo' : 'creció'}{' '}
                    {pct(Math.abs(r.reduflacion.cambioTamano))}
                  </p>
                  <p className="mt-1 text-text-soft">
                    Con el tamaño de {anio}, hoy pagarías {pesos(r.reduflacion.equivalenteTamanoOriginal)}. Su inflación real
                    fue de {pct(r.reduflacion.tasaAnualReal)} al año, no de {pct(r.tasaAnual)}.
                  </p>
                </div>
              )}

              {r.antesDeMeta && (
                <p className="mt-3 text-xs text-text-soft">
                  Banxico adoptó la meta de {META_BANXICO} % en {ANIO_META}; para años anteriores la comparación con la meta es
                  ilustrativa.
                </p>
              )}

              <div className="mt-6">
                <GraficaLineas
                  titulo={`Precio de ${nombre} de ${anio} a ${anioFin}: real, con la meta de Banxico y con el INPC`}
                  unidad="mxn"
                  eje="anio"
                  altura={280}
                  series={[
                    {
                      clave: 'producto',
                      nombre: `${nombre} (ritmo promedio)`,
                      color: 'var(--serie-2)',
                      puntos: r.trayectoria.map((p) => ({ x: String(p.anio), valor: p.producto })),
                    },
                    {
                      clave: 'inpc',
                      nombre: 'Con el INPC',
                      color: 'var(--serie-3)',
                      puntos: r.trayectoria.filter((p) => p.inpc !== null).map((p) => ({ x: String(p.anio), valor: p.inpc! })),
                    },
                    {
                      clave: 'meta',
                      nombre: 'Con la meta de 3 %',
                      color: 'var(--serie-1)',
                      puntos: r.trayectoria.map((p) => ({ x: String(p.anio), valor: p.meta })),
                    },
                  ]}
                />
                <p className="mt-2 text-xs text-text-soft">
                  La línea de tu producto supone un aumento parejo cada año: solo conocemos su precio inicial y el de hoy.
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-text-soft">Escribe el precio de entonces y el de hoy para ver el cálculo.</p>
          )}
        </div>
      </div>
    </section>
  );
}