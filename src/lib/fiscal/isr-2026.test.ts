import { describe, expect, it } from 'vitest';
import { calcularIsr, calcularIsrMensual, SUBSIDIO_2026, TARIFA_MENSUAL_2026, tarifaPara } from './isr-2026';

describe('SUBSIDIO_2026', () => {
  it('usa 15.59 % de la UMA 2025 en enero y 15.02 % de la UMA 2026 el resto del año', () => {
    expect(SUBSIDIO_2026.enero).toBe(536.21);
    expect(SUBSIDIO_2026.febreroADiciembre).toBe(535.65);
  });
});

describe('tarifaPara', () => {
  it('devuelve la tarifa mensual sin cambios', () => {
    expect(tarifaPara('mensual')).toBe(TARIFA_MENSUAL_2026);
  });

  it('coincide con la tarifa quincenal del Anexo 8 2026', () => {
    const t = tarifaPara('quincenal');
    expect(t[0]).toMatchObject({ limiteInferior: 0.01, limiteSuperior: 416.7, cuotaFija: 0, porcentaje: 1.92 });
    expect(t[1]).toMatchObject({ limiteInferior: 416.71, limiteSuperior: 3537.15, cuotaFija: 7.95, porcentaje: 6.4 });
  });

  it('coincide con la tarifa semanal y decenal del Anexo 8 2026', () => {
    expect(tarifaPara('semanal')[1]).toMatchObject({ limiteInferior: 194.47, limiteSuperior: 1650.67, cuotaFija: 3.71 });
    expect(tarifaPara('decenal')[1]).toMatchObject({ limiteInferior: 277.81, limiteSuperior: 2358.1, cuotaFija: 5.3 });
  });

  it('encadena los límites: cada inferior es el superior anterior + 0.01 y el último no tiene tope', () => {
    for (const periodo of ['diario', 'semanal', 'decenal', 'quincenal'] as const) {
      const t = tarifaPara(periodo);
      expect(t).toHaveLength(TARIFA_MENSUAL_2026.length);
      for (let i = 1; i < t.length; i++) {
        expect(t[i].limiteInferior).toBeCloseTo(t[i - 1].limiteSuperior! + 0.01, 2);
      }
      expect(t.at(-1)!.limiteSuperior).toBeNull();
    }
  });
});

describe('calcularIsr', () => {
  it('rechaza sueldos no válidos', () => {
    expect(calcularIsr(0, 'mensual', 3)).toBeNull();
    expect(calcularIsr(-100, 'mensual', 3)).toBeNull();
    expect(calcularIsr(Number.NaN, 'mensual', 3)).toBeNull();
    expect(calcularIsr(Number.POSITIVE_INFINITY, 'mensual', 3)).toBeNull();
  });

  it('calcula el ISR mensual de $10,000 con subsidio (febrero a diciembre)', () => {
    const r = calcularIsr(10000, 'mensual', 6)!;
    expect(r.renglon.limiteInferior).toBe(7168.52);
    expect(r.excedente).toBe(2831.48);
    expect(r.impuestoMarginal).toBe(308.07);
    expect(r.isrCausado).toBe(729.02);
    expect(r.subsidio).toBe(535.65);
    expect(r.isrRetenido).toBe(193.37);
    expect(r.neto).toBe(9806.63);
    expect(r.tasaEfectiva).toBe(1.93);
  });

  it('aplica el subsidio de enero', () => {
    const r = calcularIsr(10000, 'mensual', 1)!;
    expect(r.subsidio).toBe(536.21);
    expect(r.isrRetenido).toBe(192.81);
  });

  it('no aplica subsidio arriba del límite mensual', () => {
    const r = calcularIsr(20000, 'mensual', 6)!;
    expect(r.renglon.limiteInferior).toBe(17533.65);
    expect(r.isrCausado).toBe(2383.65);
    expect(r.subsidio).toBe(0);
    expect(r.isrRetenido).toBe(2383.65);
    expect(r.tasaEfectiva).toBe(11.92);
  });

  it('limita el subsidio al ISR causado: no hay saldo a favor', () => {
    const r = calcularIsr(500, 'mensual', 6)!;
    expect(r.isrCausado).toBe(9.6);
    expect(r.subsidio).toBe(9.6);
    expect(r.isrRetenido).toBe(0);
    expect(r.neto).toBe(500);
  });

  it('elige el renglón correcto en los límites', () => {
    expect(calcularIsr(844.59, 'mensual', 6)!.renglon.limiteInferior).toBe(0.01);
    expect(calcularIsr(844.6, 'mensual', 6)!.renglon.limiteInferior).toBe(844.6);
  });

  it('usa el último renglón (35 %) para ingresos altos', () => {
    const r = calcularIsr(500000, 'mensual', 6)!;
    expect(r.renglon.limiteSuperior).toBeNull();
    expect(r.excedente).toBe(74358);
    expect(r.impuestoMarginal).toBe(26025.3);
    expect(r.isrCausado).toBe(159513.84);
  });

  it('prorratea el subsidio en periodos quincenales y lo pierde si el equivalente mensual rebasa el límite', () => {
    // 5,600 / 15 × 30.4 = 11,349.33 ≤ 11,492.66
    expect(calcularIsr(5600, 'quincenal', 6)!.subsidio).toBe(264.3);
    // 5,700 / 15 × 30.4 = 11,552 > 11,492.66
    expect(calcularIsr(5700, 'quincenal', 6)!.subsidio).toBe(0);
  });

  it('calcularIsrMensual equivale a calcularIsr con periodo mensual', () => {
    expect(calcularIsrMensual(15000, 4)).toEqual(calcularIsr(15000, 'mensual', 4));
  });
});
