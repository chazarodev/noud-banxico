import { formatoValor, mesLargo } from '@/components/graficas/formato';
import { datosTablero } from '@/lib/banxico/graficas';
import { fechaLarga } from '@/lib/banxico/parse';
import { coloresOg, imagenOg, tamanoOg, tipoOg, type CifraOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'La economía de México hoy: dólar, inflación, tasa objetivo y Cetes';
export const revalidate = 3600;

export default async function Imagen() {
  const d = await datosTablero();
  const cifras = [
    d.fix.ultimo && { etiqueta: 'Dólar (FIX)', valor: formatoValor(d.fix.ultimo.valor, 'pesos', true), color: coloresOg.verde },
    d.inflacion.ultimo && { etiqueta: 'Inflación anual', valor: formatoValor(d.inflacion.ultimo.valor, 'porcentaje'), color: coloresOg.terracota },
    d.tasa.ultimo && { etiqueta: 'Tasa objetivo', valor: formatoValor(d.tasa.ultimo.valor, 'porcentaje'), color: coloresOg.indigo },
    d.cetes.ultimo && { etiqueta: 'Cetes 91 días', valor: formatoValor(d.cetes.ultimo.valor, 'porcentaje'), color: coloresOg.ocre },
  ].filter(Boolean) as CifraOg[];

  const fecha = d.fix.ultimo ? `Dólar al ${fechaLarga(d.fix.ultimo.fecha)}` : null;
  const infl = d.inflacion.ultimo ? `inflación de ${mesLargo(d.inflacion.ultimo.mes)}` : null;

  return imagenOg({
    etiqueta: 'Tablero gratuito',
    titulo: 'La economía de México hoy',
    detalle: [fecha, infl].filter(Boolean).join(' · ') || undefined,
    cifras,
  });
}