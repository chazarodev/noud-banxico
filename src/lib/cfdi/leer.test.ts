// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { leerCfdi, revisar, type MovimientoCfdi, type Punto } from './leer';

const cfdiIngreso = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
  Version="4.0" Serie="A" Folio="123" Fecha="2026-03-15T10:20:30" Moneda="USD" TipoCambio="17.1234"
  Total="1160.00" TipoDeComprobante="I">
  <cfdi:Emisor Rfc="AAA010101AAA" Nombre="EMISOR SA DE CV" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="BBB010101BBB" Nombre="RECEPTOR SA DE CV"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital UUID="11111111-2222-3333-4444-555555555555"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const cfdiPago = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:pago20="http://www.sat.gob.mx/Pagos20"
  Version="4.0" Fecha="2026-04-01T09:00:00" Moneda="XXX" Total="0" TipoDeComprobante="P">
  <cfdi:Emisor Nombre="EMISOR"/>
  <cfdi:Receptor Nombre="RECEPTOR"/>
  <cfdi:Complemento>
    <pago20:Pagos Version="2.0">
      <pago20:Pago FechaPago="2026-03-20T12:00:00" MonedaP="USD" TipoCambioP="17.05" Monto="500.00"/>
      <pago20:Pago FechaPago="2026-03-25T12:00:00" MonedaP="MXN" Monto="1000.00"/>
    </pago20:Pagos>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

describe('leerCfdi', () => {
  it('lee un comprobante de ingreso', () => {
    const r = leerCfdi('factura.xml', cfdiIngreso);
    expect(r.error).toBeUndefined();
    expect(r).toMatchObject({
      archivo: 'factura.xml',
      uuid: '11111111-2222-3333-4444-555555555555',
      serieFolio: 'A-123',
      tipo: 'I',
      emisor: 'EMISOR SA DE CV',
      receptor: 'RECEPTOR SA DE CV',
    });
    expect(r.movimientos).toEqual([
      { origen: 'comprobante', fecha: '2026-03-15', moneda: 'USD', tipoCambio: 17.1234, monto: 1160 },
    ]);
  });

  it('lee cada pago de un complemento de pagos', () => {
    const r = leerCfdi('pago.xml', cfdiPago);
    expect(r.tipo).toBe('P');
    expect(r.serieFolio).toBeUndefined();
    expect(r.uuid).toBeUndefined();
    expect(r.movimientos).toEqual([
      { origen: 'pago', fecha: '2026-03-20', moneda: 'USD', tipoCambio: 17.05, monto: 500 },
      { origen: 'pago', fecha: '2026-03-25', moneda: 'MXN', tipoCambio: null, monto: 1000 },
    ]);
  });

  it('reporta XML inválido', () => {
    const r = leerCfdi('roto.xml', '<cfdi:Comprobante');
    expect(r.error).toBe('No es un XML válido.');
    expect(r.movimientos).toEqual([]);
  });

  it('reporta XML que no es CFDI', () => {
    const r = leerCfdi('otro.xml', '<?xml version="1.0"?><Factura Total="1"/>');
    expect(r.error).toMatch(/no parece un CFDI/i);
  });
});

describe('revisar', () => {
  // Liquidación (FIX del día hábil anterior) y publicaciones en el DOF.
  const liquidacion: Punto[] = [
    { fecha: '2026-03-13', valor: 17.0 },
    { fecha: '2026-03-16', valor: 17.1234 },
    { fecha: '2026-03-17', valor: 17.2 },
  ];
  const publicaciones: Punto[] = [
    { fecha: '2026-03-13', valor: 17.1234 },
    { fecha: '2026-03-17', valor: 17.3 },
  ];
  const mov = (m: Partial<MovimientoCfdi>): MovimientoCfdi => ({
    origen: 'comprobante',
    fecha: '2026-03-16',
    moneda: 'USD',
    tipoCambio: 17.1234,
    monto: 1000,
    ...m,
  });

  it('no aplica a pesos, XXX, otras monedas o sin tipo de cambio', () => {
    expect(revisar(mov({ moneda: 'MXN' }), liquidacion, publicaciones)).toEqual({ estado: 'no-aplica', motivo: 'Factura en pesos' });
    expect(revisar(mov({ moneda: 'XXX' }), liquidacion, publicaciones)).toEqual({ estado: 'no-aplica', motivo: 'Sin moneda (XXX)' });
    expect(revisar(mov({ moneda: 'EUR' }), liquidacion, publicaciones)).toMatchObject({ estado: 'no-aplica', motivo: expect.stringMatching(/EUR/) });
    expect(revisar(mov({ tipoCambio: null }), liquidacion, publicaciones)).toMatchObject({ estado: 'no-aplica' });
  });

  it('no aplica fuera del periodo disponible', () => {
    expect(revisar(mov({ fecha: '2026-03-01' }), liquidacion, publicaciones)).toMatchObject({ estado: 'no-aplica' });
    expect(revisar(mov({}), [], publicaciones)).toMatchObject({ estado: 'no-aplica' });
  });

  it('marca correcto el tipo de cambio que coincide, con la fecha de publicación de origen', () => {
    expect(revisar(mov({ tipoCambio: 17.12341 }), liquidacion, publicaciones)).toEqual({
      estado: 'correcto',
      esperado: 17.1234,
      origen: '2026-03-13',
    });
  });

  it('usa el último dato disponible en fines de semana', () => {
    expect(revisar(mov({ fecha: '2026-03-15', tipoCambio: 17.0 }), liquidacion, publicaciones)).toMatchObject({
      estado: 'correcto',
      esperado: 17.0,
    });
  });

  it('detecta el error de usar el tipo de cambio publicado el mismo día', () => {
    expect(revisar(mov({ fecha: '2026-03-17', tipoCambio: 17.3 }), liquidacion, publicaciones)).toEqual({
      estado: 'mismo-dia',
      esperado: 17.2,
      mismoDia: 17.3,
      origen: '2026-03-13',
    });
  });

  it('calcula la diferencia y su impacto en pesos', () => {
    expect(revisar(mov({ tipoCambio: 17.5, monto: 1000 }), liquidacion, publicaciones)).toEqual({
      estado: 'diferente',
      esperado: 17.1234,
      diferencia: 0.3766,
      impactoMxn: 376.6,
      origen: '2026-03-13',
    });
  });
});
