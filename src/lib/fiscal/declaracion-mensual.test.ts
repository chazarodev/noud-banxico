import { describe, expect, it } from 'vitest';
import { calcularPlataformas, calcularResico, type EntradaPlataformas } from './declaracion-mensual';

describe('calcularResico', () => {
  it('rechaza ingresos no válidos', () => {
    expect(calcularResico({ ingresos: 0, aEmpresas: 0, tipo: 'servicios', tasaIva: 16, ivaGastos: 0 })).toBeNull();
  });

  it('calcula retenciones, ISR e IVA del mes en servicios', () => {
    const r = calcularResico({ ingresos: 40000, aEmpresas: 10000, tipo: 'servicios', tasaIva: 16, ivaGastos: 1000 })!;
    expect(r.ivaCobrado).toBe(6400);
    expect(r.isrRetenido).toBe(125);
    expect(r.ivaRetenido).toBe(1066.67);
    expect(r.tasaIsr).toBe(1.1);
    expect(r.isrCausado).toBe(440);
    expect(r.isrAPagar).toBe(315);
    expect(r.ivaAPagar).toBe(4333.33);
  });

  it('no retiene IVA en ventas de productos', () => {
    const r = calcularResico({ ingresos: 40000, aEmpresas: 10000, tipo: 'ventas', tasaIva: 16, ivaGastos: 0 })!;
    expect(r.ivaRetenido).toBe(0);
    expect(r.isrRetenido).toBe(125);
  });

  it('acota lo cobrado a empresas entre 0 y los ingresos, e ignora IVA de gastos negativo', () => {
    const alto = calcularResico({ ingresos: 10000, aEmpresas: 50000, tipo: 'servicios', tasaIva: 16, ivaGastos: -500 })!;
    expect(alto.isrRetenido).toBe(125);
    expect(alto.ivaAPagar).toBe(533.33); // 1600 − 1066.67
    const negativo = calcularResico({ ingresos: 10000, aEmpresas: -1, tipo: 'servicios', tasaIva: 16, ivaGastos: 0 })!;
    expect(negativo.isrRetenido).toBe(0);
  });

  it('con tasa 0 % no hay IVA', () => {
    const r = calcularResico({ ingresos: 20000, aEmpresas: 20000, tipo: 'servicios', tasaIva: 0, ivaGastos: 0 })!;
    expect(r.ivaCobrado).toBe(0);
    expect(r.ivaRetenido).toBe(0);
  });
});

const sinIngresos = { transporte: 0, hospedaje: 0, ventas: 0 };
const entrada = (e: Partial<EntradaPlataformas>): EntradaPlataformas => ({
  ingresos: sinIngresos,
  conRfc: true,
  definitivo: false,
  ivaGastos: 0,
  ...e,
});

describe('calcularPlataformas', () => {
  it('devuelve null sin ingresos', () => {
    expect(calcularPlataformas(entrada({}))).toBeNull();
    expect(calcularPlataformas(entrada({ ingresos: { transporte: -10, hospedaje: 0, ventas: 0 } }))).toBeNull();
  });

  it('retiene 2.1 % de ISR y 50 % del IVA en transporte con RFC', () => {
    const r = calcularPlataformas(entrada({ ingresos: { ...sinIngresos, transporte: 10000 } }))!;
    expect(r.retIsr).toBe(210);
    expect(r.ivaCobrado).toBe(1600);
    expect(r.retIva).toBe(800);
    expect(r.deposito).toBe(10590);
    expect(r.ivaAPagar).toBe(800);
  });

  it('aplica la tasa de cada tipo de plataforma', () => {
    const r = calcularPlataformas(entrada({ ingresos: { transporte: 1000, hospedaje: 1000, ventas: 1000 } }))!;
    expect(r.porTipo.map((t) => t.retIsr)).toEqual([21, 40, 25]);
    expect(r.retIsr).toBe(86);
    expect(r.ingresos).toBe(3000);
  });

  it('sin RFC retiene 20 % de ISR y todo el IVA, y no permite pago definitivo', () => {
    const r = calcularPlataformas(entrada({ ingresos: { ...sinIngresos, ventas: 10000 }, conRfc: false, definitivo: true }))!;
    expect(r.retIsr).toBe(2000);
    expect(r.retIva).toBe(1600);
    expect(r.definitivo).toBe(false);
    expect(r.ivaAPagar).toBe(0);
  });

  it('con pago definitivo no hay IVA a pagar ni acreditamiento', () => {
    const r = calcularPlataformas(entrada({ ingresos: { ...sinIngresos, hospedaje: 10000 }, definitivo: true, ivaGastos: 5000 }))!;
    expect(r.definitivo).toBe(true);
    expect(r.ivaAPagar).toBe(0);
    expect(r.saldoIva).toBe(0);
  });

  it('reporta saldo a favor cuando el IVA de gastos supera al pendiente', () => {
    const r = calcularPlataformas(entrada({ ingresos: { ...sinIngresos, transporte: 10000 }, ivaGastos: 1000 }))!;
    expect(r.ivaAPagar).toBe(0);
    expect(r.saldoIva).toBe(200);
  });
});
