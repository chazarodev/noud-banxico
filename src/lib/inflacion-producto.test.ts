import { describe, expect, it } from 'vitest';
import { calcular, inpcPorAnio, type PuntoMes } from './inflacion-producto';

const meses = (anio: number, hasta: number, valor: (m: number) => number): PuntoMes[] =>
  Array.from({ length: hasta }, (_, i) => ({ mes: `${anio}-${String(i + 1).padStart(2, '0')}`, valor: valor(i + 1) }));

// 2020 con promedio 100 y un último dato de 120 en junio de 2023. 2021 y 2022 no están en la serie.
const indice: PuntoMes[] = [...meses(2020, 12, () => 100), ...meses(2023, 6, () => 120)];

describe('inpcPorAnio', () => {
  it('promedia los meses de cada año, aunque esté incompleto', () => {
    const p = inpcPorAnio([
      { mes: '2024-01', valor: 10 },
      { mes: '2024-02', valor: 20 },
      { mes: '2025-01', valor: 30 },
    ]);
    expect(p.get(2024)).toBe(15);
    expect(p.get(2025)).toBe(30);
    expect(p.size).toBe(2);
  });
});

describe('calcular', () => {
  it('devuelve null sin datos suficientes o con precios no válidos', () => {
    expect(calcular({ precioInicial: 10, precioHoy: 12, anio: 2020 }, [])).toBeNull();
    expect(calcular({ precioInicial: 0, precioHoy: 12, anio: 2020 }, indice)).toBeNull();
    expect(calcular({ precioInicial: 10, precioHoy: -1, anio: 2020 }, indice)).toBeNull();
    expect(calcular({ precioInicial: 10, precioHoy: 12, anio: 2023 }, indice)).toBeNull(); // menos de un año
    expect(calcular({ precioInicial: 10, precioHoy: 12, anio: 2021 }, indice)).toBeNull(); // sin INPC del año
  });

  it('compara la inflación del producto con la meta y el INPC', () => {
    const r = calcular({ precioInicial: 10, precioHoy: 13.31, anio: 2020 }, indice)!;
    expect(r.anios).toBe(3);
    expect(r.acumulada).toBe(33.1);
    expect(r.tasaAnual).toBe(10);
    expect(r.conMeta).toBe(10.93); // 10 × 1.03³
    expect(r.conMetaAlta).toBe(11.25); // 10 × 1.04³
    expect(r.conInpc).toBe(12);
    expect(r.inflacionInpcAnual).toBe(6.27); // 1.2^(1/3) − 1
    expect(r.mesInpc).toBe('2023-06');
    expect(r.antesDeMeta).toBe(false);
    expect(r.reduflacion).toBeNull();
  });

  it('arma la trayectoria año por año y deja en null los años sin INPC', () => {
    const r = calcular({ precioInicial: 10, precioHoy: 13.31, anio: 2020 }, indice)!;
    expect(r.trayectoria).toEqual([
      { anio: 2020, producto: 10, meta: 10, inpc: 10 },
      { anio: 2021, producto: 11, meta: 10.3, inpc: null },
      { anio: 2022, producto: 12.1, meta: 10.61, inpc: null },
      { anio: 2023, producto: 13.31, meta: 10.93, inpc: 12 },
    ]);
  });

  it('marca los años anteriores a la meta de inflación', () => {
    const serie = [...meses(2001, 12, () => 50), ...meses(2003, 1, () => 60)];
    expect(calcular({ precioInicial: 5, precioHoy: 6, anio: 2001 }, serie)!.antesDeMeta).toBe(true);
  });

  it('calcula la reduflación cuando cambia el tamaño', () => {
    const r = calcular({ precioInicial: 10, precioHoy: 13.31, anio: 2020, gramosInicial: 50, gramosHoy: 45 }, indice)!;
    expect(r.reduflacion).not.toBeNull();
    expect(r.reduflacion!.cambioTamano).toBe(-10);
    expect(r.reduflacion!.precioPorGramoInicial).toBeCloseTo(0.2);
    expect(r.reduflacion!.precioPorGramoHoy).toBeCloseTo(13.31 / 45);
    expect(r.reduflacion!.equivalenteTamanoOriginal).toBe(14.79);
    expect(r.reduflacion!.tasaAnualReal).toBe(13.93); // (14.79 ÷ 10)^(1/3) − 1
  });

  it('ignora la reduflación si el tamaño no cambia o falta un dato', () => {
    const e = { precioInicial: 10, precioHoy: 13.31, anio: 2020 };
    expect(calcular({ ...e, gramosInicial: 50, gramosHoy: 50 }, indice)!.reduflacion).toBeNull();
    expect(calcular({ ...e, gramosInicial: 50 }, indice)!.reduflacion).toBeNull();
    expect(calcular({ ...e, gramosInicial: 50, gramosHoy: 0 }, indice)!.reduflacion).toBeNull();
  });
});
