import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  esFechaISO,
  esValido,
  fechaCorta,
  fechaLarga,
  formatoNumero,
  hoyCDMX,
  mesLargo,
  parseDato,
  parseFecha,
} from './parse';

describe('parseDato', () => {
  it('convierte números con separador de miles', () => {
    expect(parseDato('17,234.5000')).toBe(17234.5);
    expect(parseDato(' 18.1234 ')).toBe(18.1234);
    expect(parseDato('-0.25')).toBe(-0.25);
  });

  it('devuelve null para datos vacíos, N/E o no numéricos', () => {
    expect(parseDato(undefined)).toBeNull();
    expect(parseDato('')).toBeNull();
    expect(parseDato('   ')).toBeNull();
    expect(parseDato('N/E')).toBeNull();
    expect(parseDato('n/e')).toBeNull();
    expect(parseDato('abc')).toBeNull();
  });
});

describe('parseFecha', () => {
  it('convierte DD/MM/AAAA a AAAA-MM-DD', () => {
    expect(parseFecha('31/01/2023')).toBe('2023-01-31');
    expect(parseFecha('1/2/2026')).toBe('2026-02-01');
  });
});

describe('esFechaISO', () => {
  it('acepta fechas existentes en formato AAAA-MM-DD', () => {
    expect(esFechaISO('2026-02-28')).toBe(true);
    expect(esFechaISO('2024-02-29')).toBe(true);
  });

  it('rechaza fechas inexistentes o mal formadas', () => {
    expect(esFechaISO('2026-02-29')).toBe(false);
    expect(esFechaISO('2026-02-30')).toBe(false);
    expect(esFechaISO('2026-13-01')).toBe(false);
    expect(esFechaISO('2026-1-01')).toBe(false);
    expect(esFechaISO('01/02/2026')).toBe(false);
    expect(esFechaISO('')).toBe(false);
  });
});

describe('esValido', () => {
  it('filtra puntos sin valor', () => {
    const puntos = [
      { fecha: '2026-01-01', valor: 1 },
      { fecha: '2026-01-02', valor: null },
      { fecha: '2026-01-03', valor: 0 },
    ];
    expect(puntos.filter(esValido).map((p) => p.fecha)).toEqual(['2026-01-01', '2026-01-03']);
  });
});

describe('formatos de fecha', () => {
  it('no recorre la fecha un día por la zona horaria', () => {
    expect(fechaLarga('2026-11-20')).toBe('20 de noviembre de 2026');
    expect(fechaLarga('2026-01-01')).toBe('1 de enero de 2026');
    expect(fechaCorta('2026-11-20')).toMatch(/^20 nov\.? 2026$/);
    expect(mesLargo('2026-10-01')).toBe('octubre de 2026');
  });
});

describe('formatoNumero', () => {
  it('usa separadores de es-MX y los decimales pedidos', () => {
    expect(formatoNumero(1234.5, 2)).toBe('1,234.50');
    expect(formatoNumero(18.123456, 4)).toBe('18.1235');
    expect(formatoNumero(1000000, 0)).toBe('1,000,000');
  });
});

describe('hoyCDMX', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('usa la fecha de la Ciudad de México, no la de UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T02:00:00Z')); // 20:00 del 6 de diciembre en CDMX
    expect(hoyCDMX()).toBe('2026-12-06');
    vi.setSystemTime(new Date('2026-12-07T07:00:00Z'));
    expect(hoyCDMX()).toBe('2026-12-07');
  });
});
