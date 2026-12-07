import { describe, expect, it } from 'vitest';
import { calcularActualizacion, mesAnterior, mesesDeMora, type InpcMensual, type ResultadoActualizacion } from './actualizacion';

describe('mesAnterior', () => {
  it('resta un mes y cruza el año', () => {
    expect(mesAnterior('2026-03')).toBe('2026-02');
    expect(mesAnterior('2026-10')).toBe('2026-09');
    expect(mesAnterior('2026-01')).toBe('2025-12');
  });
});

describe('mesesDeMora', () => {
  it('es 0 si se paga a tiempo', () => {
    expect(mesesDeMora('2026-01-17', '2026-01-17')).toBe(0);
    expect(mesesDeMora('2026-01-17', '2026-01-10')).toBe(0);
  });

  it('cuenta al menos un mes por cualquier fracción', () => {
    expect(mesesDeMora('2026-01-17', '2026-01-20')).toBe(1);
  });

  it('cuenta meses completos y suma uno si el día de pago rebasa el de vencimiento', () => {
    expect(mesesDeMora('2026-01-17', '2026-03-17')).toBe(2);
    expect(mesesDeMora('2026-01-17', '2026-03-18')).toBe(3);
    expect(mesesDeMora('2025-11-17', '2026-02-10')).toBe(3);
  });
});

const inpc: InpcMensual[] = [
  { mes: '2025-10', valor: 100 },
  { mes: '2025-11', valor: 101 },
  { mes: '2025-12', valor: 101.5 },
  { mes: '2026-01', valor: 102.3456 },
];

const ok = (r: ReturnType<typeof calcularActualizacion>) => {
  if ('error' in r) throw new Error(r.error);
  return r as ResultadoActualizacion;
};

describe('calcularActualizacion', () => {
  it('valida las entradas', () => {
    expect(calcularActualizacion(0, '2026-01-17', '2026-02-17', inpc)).toHaveProperty('error');
    expect(calcularActualizacion(1000, '2020-12-17', '2026-02-17', inpc)).toHaveProperty('error');
    expect(calcularActualizacion(1000, '2026-01-17', '2026-01-10', inpc)).toHaveProperty('error');
    expect(calcularActualizacion(1000, '2025-11-17', '2026-02-10', [])).toEqual({ error: 'No hay INPC disponible para esas fechas.' });
  });

  it('calcula factor truncado, recargos por tramos de año y total', () => {
    const r = ok(calcularActualizacion(10000, '2025-11-17', '2026-02-10', inpc));
    expect(r.inpcReciente).toEqual({ mes: '2026-01', valor: 102.3456, sustituto: false });
    expect(r.inpcAntiguo).toEqual({ mes: '2025-10', valor: 100, sustituto: false });
    expect(r.factor).toBe(1.0234); // 1.023456 truncado a 4 decimales
    expect(r.actualizada).toBe(10234);
    expect(r.actualizacion).toBe(234);
    expect(r.meses).toBe(3);
    expect(r.tramos).toEqual([
      { anio: 2025, meses: 2, tasa: 1.47 },
      { anio: 2026, meses: 1, tasa: 2.07 },
    ]);
    expect(r.tasaTotal).toBe(5.01);
    expect(r.recargos).toBe(512.72);
    expect(r.total).toBe(10746.72);
    expect(r.aviso).toBeUndefined();
  });

  it('usa el último INPC publicado si el del mes aún no existe y lo avisa', () => {
    const r = ok(calcularActualizacion(10000, '2025-11-17', '2026-04-10', inpc));
    expect(r.inpcReciente).toEqual({ mes: '2026-01', valor: 102.3456, sustituto: true });
    expect(r.aviso).toMatch(/2026-01/);
  });

  it('nunca usa un factor menor a 1', () => {
    const deflacion: InpcMensual[] = [
      { mes: '2026-01', valor: 100 },
      { mes: '2026-02', valor: 99 },
    ];
    const r = ok(calcularActualizacion(1000, '2026-02-17', '2026-03-17', deflacion));
    expect(r.factor).toBe(1);
    expect(r.actualizacion).toBe(0);
  });

  it('limita los recargos a 60 meses', () => {
    const serie: InpcMensual[] = [
      { mes: '2020-12', valor: 100 },
      { mes: '2026-10', valor: 100 },
    ];
    const r = ok(calcularActualizacion(1000, '2021-01-17', '2026-12-01', serie));
    expect(r.meses).toBe(60);
    expect(r.tramos.reduce((s, t) => s + t.meses, 0)).toBe(60);
    expect(r.tramos.map((t) => t.anio)).toEqual([2021, 2022, 2023, 2024, 2025]);
  });

  it('usa la última tasa conocida para años sin tasa en la tabla y lo avisa', () => {
    const serie: InpcMensual[] = [
      { mes: '2027-11', valor: 100 },
      { mes: '2028-01', valor: 100 },
    ];
    const r = ok(calcularActualizacion(1000, '2027-12-17', '2028-02-17', serie));
    expect(r.tramos).toEqual([
      { anio: 2027, meses: 1, tasa: 2.07 },
      { anio: 2028, meses: 1, tasa: 2.07 },
    ]);
    expect(r.aviso).toMatch(/Para 2028/);
  });

  it('el aviso del INPC sustituto tiene prioridad sobre el de la tasa', () => {
    const serie: InpcMensual[] = [{ mes: '2027-11', valor: 100 }];
    const r = ok(calcularActualizacion(1000, '2027-12-17', '2028-02-17', serie));
    expect(r.aviso).toMatch(/INPC de 2027-11/);
  });
});
