import { describe, expect, it } from 'vitest';
import { calcularAguinaldo, diasTrabajados2026, EXENTO_AGUINALDO_2026 } from './aguinaldo-2026';

describe('EXENTO_AGUINALDO_2026', () => {
  it('equivale a 30 UMA diarias', () => {
    expect(EXENTO_AGUINALDO_2026).toBe(3519.3);
  });
});

describe('diasTrabajados2026', () => {
  it('cuenta el año completo si no hay fecha o si entró antes de 2026', () => {
    expect(diasTrabajados2026()).toBe(365);
    expect(diasTrabajados2026('')).toBe(365);
    expect(diasTrabajados2026('2020-05-01')).toBe(365);
    expect(diasTrabajados2026('2026-01-01')).toBe(365);
  });

  it('cuenta desde la fecha de ingreso hasta el 31 de diciembre, inclusive', () => {
    expect(diasTrabajados2026('2026-07-01')).toBe(184);
    expect(diasTrabajados2026('2026-12-31')).toBe(1);
  });

  it('devuelve 0 si entra después de 2026', () => {
    expect(diasTrabajados2026('2027-01-01')).toBe(0);
  });
});

describe('calcularAguinaldo', () => {
  it('rechaza entradas no válidas', () => {
    expect(calcularAguinaldo({ sueldoMensual: 0, diasAguinaldo: 15 })).toBeNull();
    expect(calcularAguinaldo({ sueldoMensual: 10000, diasAguinaldo: 0 })).toBeNull();
    expect(calcularAguinaldo({ sueldoMensual: Number.NaN, diasAguinaldo: 15 })).toBeNull();
    expect(calcularAguinaldo({ sueldoMensual: 10000, diasAguinaldo: 15, fechaIngreso: '2027-02-01' })).toBeNull();
  });

  it('calcula 15 días de un sueldo de $10,000 por ambos métodos', () => {
    const r = calcularAguinaldo({ sueldoMensual: 10000, diasAguinaldo: 15 })!;
    expect(r.salarioDiario).toBe(333.33);
    expect(r.diasTrabajados).toBe(365);
    expect(r.diasProporcionales).toBe(15);
    expect(r.bruto).toBe(5000);
    expect(r.exento).toBe(3519.3);
    expect(r.gravado).toBe(1480.7);

    // Art. 96: ISR retenido del mes con aguinaldo (11,480.70 → 354.47) menos sin aguinaldo (193.37).
    expect(r.ley.detalle).toEqual([
      ['ISR del mes con aguinaldo gravado', 354.47],
      ['ISR del mes sin aguinaldo', 193.37],
    ]);
    expect(r.ley.isr).toBe(161.1);
    expect(r.ley.neto).toBe(4838.9);

    // Art. 174 RLISR: promedio 123.32, diferencia 742.43 − 729.02 = 13.41.
    expect(r.reglamento.detalle[0]).toEqual(['Promedio mensual del gravado (÷365 ×30.4)', 123.32]);
    expect(r.reglamento.detalle[1]).toEqual(['Diferencia de ISR', 13.41]);
    expect(r.reglamento.detalle[2]).toEqual(['Tasa aplicable (%)', 10.87]);
    expect(r.reglamento.isr).toBe(161.01);
    expect(r.reglamento.neto).toBe(4838.99);
  });

  it('no calcula ISR si todo el aguinaldo está exento', () => {
    const r = calcularAguinaldo({ sueldoMensual: 6000, diasAguinaldo: 15 })!;
    expect(r.bruto).toBe(3000);
    expect(r.exento).toBe(3000);
    expect(r.gravado).toBe(0);
    expect(r.ley.isr).toBe(0);
    expect(r.reglamento.isr).toBe(0);
    expect(r.ley.neto).toBe(3000);
  });

  it('prorratea los días si entró a mitad de año', () => {
    const r = calcularAguinaldo({ sueldoMensual: 9000, diasAguinaldo: 15, fechaIngreso: '2026-07-01' })!;
    expect(r.diasTrabajados).toBe(184);
    expect(r.diasProporcionales).toBe(7.5616); // 15 × 184 / 365
    expect(r.bruto).toBe(2268.48); // 300 × 7.5616
    expect(r.gravado).toBe(0);
  });

  it('refleja la pérdida del subsidio en el método de ley', () => {
    // Sueldo con subsidio; el aguinaldo gravado lo lleva arriba del límite de 11,492.66.
    const r = calcularAguinaldo({ sueldoMensual: 11000, diasAguinaldo: 30 })!;
    expect(r.gravado).toBeGreaterThan(492.66);
    expect(r.ley.isr).toBeGreaterThan(r.reglamento.isr);
  });
});
