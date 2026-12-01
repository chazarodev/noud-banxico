// Declaración mensual estimada 2026 para personas físicas: RESICO y plataformas tecnológicas.
// Fundamentos:
// - RESICO: art. 113-E LISR (tabla mensual sobre ingresos cobrados sin IVA, sin deducciones);
//   IVA del mes: trasladado − retenido − acreditable.
// - Plataformas: art. 113-A LISR (retención de ISR: 2.1 % transporte y entrega, 4 % hospedaje),
//   art. 25 fr. VI LIF 2026 (2.5 % en venta de bienes y servicios, antes 1 %), 20 % sin RFC;
//   art. 18-J fr. II a) LIVA (retención de 50 % del IVA; 100 % sin RFC);
//   arts. 113-B LISR y 18-L/18-M LIVA (opción de pago definitivo: ingresos por plataformas del año
//   anterior ≤ $300,000 y, fuera de ellas, solo sueldos o intereses; sin deducciones ni IVA acreditable).
// Revisar cada año: las tasas de plataformas pueden cambiar en la Ley de Ingresos.

import { impuestoMesResico, TABLA_RESICO_MENSUAL, type ImpuestoMes } from './factura';

const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------- RESICO ----------
export type TasaIva = 16 | 8 | 0;
export type TipoResico = 'servicios' | 'ventas';

export type EntradaResico = {
  ingresos: number; // todo lo cobrado en el mes, sin IVA
  aEmpresas: number; // parte cobrada a personas morales (te retienen)
  tipo: TipoResico; // servicios y rentas: retienen 2/3 del IVA; ventas de productos: no
  tasaIva: TasaIva; // 0 = exento o tasa 0 %
  ivaGastos: number; // IVA acreditable de gastos pagados en el mes
};

export type ResultadoResico = ImpuestoMes & {
  ivaCobrado: number;
  isrRetenido: number;
  ivaRetenido: number;
};

export function calcularResico(e: EntradaResico): ResultadoResico | null {
  if (!(e.ingresos > 0)) return null;
  const aEmpresas = Math.min(Math.max(e.aEmpresas, 0), e.ingresos);
  const ivaCobrado = r2((e.ingresos * e.tasaIva) / 100);
  const isrRetenido = r2(aEmpresas * 0.0125);
  const ivaRetenido = e.tipo === 'servicios' ? r2((aEmpresas * e.tasaIva * 2) / 3 / 100) : 0;
  const m = impuestoMesResico(e.ingresos, isrRetenido, ivaCobrado, ivaRetenido, Math.max(e.ivaGastos, 0));
  return { ...m, ivaCobrado, isrRetenido, ivaRetenido };
}

export { TABLA_RESICO_MENSUAL };

// ---------- Plataformas tecnológicas ----------
export type TipoPlataforma = 'transporte' | 'hospedaje' | 'ventas';

export const TIPOS_PLATAFORMA: { valor: TipoPlataforma; texto: string; ejemplos: string; tasaIsr: number }[] = [
  { valor: 'transporte', texto: 'Transporte de pasajeros y entrega', ejemplos: 'Uber, DiDi, Rappi', tasaIsr: 2.1 },
  { valor: 'hospedaje', texto: 'Hospedaje', ejemplos: 'Airbnb, Booking', tasaIsr: 4 },
  { valor: 'ventas', texto: 'Venta de productos y otros servicios', ejemplos: 'Mercado Libre, Amazon', tasaIsr: 2.5 },
];

export const TASA_ISR_SIN_RFC = 20;
export const TOPE_PAGO_DEFINITIVO = 300_000;
const TASA_IVA_PLATAFORMAS = 16;

export type EntradaPlataformas = {
  ingresos: Record<TipoPlataforma, number>; // del mes, sin IVA
  conRfc: boolean; // si diste tu RFC a la plataforma
  definitivo: boolean; // opción de pago definitivo (113-B LISR / 18-M LIVA)
  ivaGastos: number; // solo cuenta si no es pago definitivo
};

export type ResultadoPlataformas = {
  ingresos: number;
  ivaCobrado: number;
  retIsr: number;
  retIva: number;
  porTipo: { valor: TipoPlataforma; ingresos: number; tasaIsr: number; retIsr: number }[];
  deposito: number; // antes de comisiones de la plataforma
  definitivo: boolean;
  ivaAPagar: number;
  saldoIva: number;
};

export function calcularPlataformas(e: EntradaPlataformas): ResultadoPlataformas | null {
  const porTipo = TIPOS_PLATAFORMA.map((t) => {
    const ingresos = e.ingresos[t.valor] > 0 ? e.ingresos[t.valor] : 0;
    const tasaIsr = e.conRfc ? t.tasaIsr : TASA_ISR_SIN_RFC;
    return { valor: t.valor, ingresos, tasaIsr, retIsr: r2((ingresos * tasaIsr) / 100) };
  });
  const ingresos = r2(porTipo.reduce((s, t) => s + t.ingresos, 0));
  if (!(ingresos > 0)) return null;

  const ivaCobrado = r2((ingresos * TASA_IVA_PLATAFORMAS) / 100);
  const retIsr = r2(porTipo.reduce((s, t) => s + t.retIsr, 0));
  const retIva = r2(ivaCobrado * (e.conRfc ? 0.5 : 1));
  // Sin RFC no se puede ejercer la opción de pago definitivo.
  const definitivo = e.definitivo && e.conRfc;
  const iva = definitivo ? 0 : r2(ivaCobrado - retIva - e.ivaGastos);

  return {
    ingresos,
    ivaCobrado,
    retIsr,
    retIva,
    porTipo,
    deposito: r2(ingresos + ivaCobrado - retIsr - retIva),
    definitivo,
    ivaAPagar: Math.max(0, iva),
    saldoIva: Math.max(0, -iva),
  };
}