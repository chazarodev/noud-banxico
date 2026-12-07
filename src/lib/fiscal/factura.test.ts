import { describe, expect, it } from 'vitest';
import { calcularFactura, impuestoMesResico, tasas, type Entrada } from './factura';

const base: Entrada = {
  regimen: 'general',
  actividad: 'honorarios',
  cliente: 'empresa',
  ivaFrontera: false,
  modo: 'subtotal',
  monto: 10000,
};

describe('tasas', () => {
  it('honorarios en régimen general a empresa: 16 % IVA, 10 % ISR y 2/3 de IVA retenidos', () => {
    const t = tasas(base);
    expect(t.tasaIva).toBe(16);
    expect(t.tasaRetIsr).toBe(10);
    expect(t.tasaRetIva).toBe(10.6667);
    expect(t.claveRegimen).toMatch(/^612/);
  });

  it('RESICO retiene 1.25 % de ISR y usa la clave 626', () => {
    const t = tasas({ ...base, regimen: 'resico' });
    expect(t.tasaRetIsr).toBe(1.25);
    expect(t.claveRegimen).toMatch(/^626/);
  });

  it('renta de casa sin amueblar: exenta de IVA, sin retención de IVA, clave 606', () => {
    const t = tasas({ ...base, actividad: 'renta-casa' });
    expect(t.tasaIva).toBe(0);
    expect(t.tasaRetIsr).toBe(10);
    expect(t.tasaRetIva).toBe(0);
    expect(t.claveRegimen).toMatch(/^606/);
    expect(t.notas.join(' ')).toMatch(/exenta de IVA/);
  });

  it('renta de casa amueblada causa IVA y retención de 2/3', () => {
    const t = tasas({ ...base, actividad: 'renta-casa-amueblada' });
    expect(t.tasaIva).toBe(16);
    expect(t.tasaRetIva).toBe(10.6667);
  });

  it('venta de productos en régimen general: sin retenciones', () => {
    const t = tasas({ ...base, actividad: 'venta' });
    expect(t.tasaRetIsr).toBe(0);
    expect(t.tasaRetIva).toBe(0);
  });

  it('autotransporte: retención de IVA de 4 %', () => {
    expect(tasas({ ...base, actividad: 'autotransporte' }).tasaRetIva).toBe(4);
  });

  it('región fronteriza: IVA de 8 % y retención de 2/3 de esa tasa', () => {
    const t = tasas({ ...base, ivaFrontera: true });
    expect(t.tasaIva).toBe(8);
    expect(t.tasaRetIva).toBe(5.3333);
    expect(t.notas.join(' ')).toMatch(/región fronteriza/);
  });

  it('a personas físicas no hay retenciones', () => {
    const t = tasas({ ...base, cliente: 'persona' });
    expect(t.tasaRetIsr).toBe(0);
    expect(t.tasaRetIva).toBe(0);
    expect(t.notas.join(' ')).toMatch(/no hay retenciones/);
  });
});

describe('calcularFactura', () => {
  it('rechaza montos no válidos', () => {
    expect(calcularFactura({ ...base, monto: 0 })).toBeNull();
    expect(calcularFactura({ ...base, monto: -5 })).toBeNull();
    expect(calcularFactura({ ...base, monto: Number.NaN })).toBeNull();
  });

  it('desglosa honorarios a partir del subtotal', () => {
    const f = calcularFactura(base)!;
    expect(f).toMatchObject({ subtotal: 10000, iva: 1600, retIsr: 1000, retIva: 1066.67, total: 11600, deposito: 9533.33 });
  });

  it('desglosa RESICO a partir del subtotal', () => {
    const f = calcularFactura({ ...base, regimen: 'resico' })!;
    expect(f).toMatchObject({ retIsr: 125, retIva: 1066.67, total: 11600, deposito: 10408.33 });
  });

  it('despeja el subtotal desde el total', () => {
    expect(calcularFactura({ ...base, modo: 'total', monto: 11600 })!.subtotal).toBe(10000);
  });

  it('despeja el subtotal desde el depósito', () => {
    const f = calcularFactura({ ...base, modo: 'deposito', monto: 9533.33 })!;
    expect(f.subtotal).toBe(10000);
    expect(f.deposito).toBe(9533.33);
  });

  it('el depósito es igual al total cuando no hay retenciones', () => {
    const f = calcularFactura({ ...base, cliente: 'persona' })!;
    expect(f.deposito).toBe(f.total);
  });
});

describe('impuestoMesResico', () => {
  it('aplica la tasa del renglón y resta la retención', () => {
    const m = impuestoMesResico(30000, 100, 4800, 0, 1000);
    expect(m.tasaIsr).toBe(1.1);
    expect(m.isrCausado).toBe(330);
    expect(m.isrAPagar).toBe(230);
    expect(m.ivaAPagar).toBe(3800);
    expect(m.saldoIva).toBe(0);
  });

  it('usa 1 % hasta $25,000 inclusive', () => {
    expect(impuestoMesResico(25000, 0, 0, 0, 0).tasaIsr).toBe(1);
    expect(impuestoMesResico(25000.01, 0, 0, 0, 0).tasaIsr).toBe(1.1);
  });

  it('no deja ISR negativo si la retención supera al causado', () => {
    expect(impuestoMesResico(10000, 500, 0, 0, 0).isrAPagar).toBe(0);
  });

  it('devuelve tasa null si rebasa el límite mensual de RESICO', () => {
    const m = impuestoMesResico(300000, 0, 0, 0, 0);
    expect(m.tasaIsr).toBeNull();
    expect(m.isrCausado).toBe(0);
  });

  it('reporta saldo a favor de IVA', () => {
    const m = impuestoMesResico(10000, 0, 1600, 1066.67, 1000);
    expect(m.ivaAPagar).toBe(0);
    expect(m.saldoIva).toBe(466.67);
  });
});
