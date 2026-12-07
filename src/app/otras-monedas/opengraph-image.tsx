import { datosMonedas } from '@/lib/banxico/monedas';
import { fechaLarga } from '@/lib/banxico/parse';
import { coloresOg, imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Tipo de cambio del euro, yen, dólar canadiense y otras monedas hoy';
export const revalidate = 3600;

const COLORES = [coloresOg.verde, coloresOg.terracota, coloresOg.indigo, coloresOg.ocre];

export default async function Imagen() {
  const monedas = await datosMonedas();
  const fecha = monedas.map((m) => m.actual.fecha).sort().at(-1);
  return imagenOg({
    etiqueta: 'Otras monedas hoy',
    titulo: 'Euro, yen y otras monedas',
    detalle: fecha ? `Tipos de cambio de Banxico al ${fechaLarga(fecha)}` : undefined,
    cifras: monedas.slice(0, 4).map((m, i) => ({
      etiqueta: m.codigo,
      // El yen vale centavos: con dos decimales perdería precisión, así que lleva cuatro.
      valor: `$${m.actual.valor.toFixed(m.actual.valor < 1 ? 4 : 2)}`,
      color: COLORES[i],
    })),
  });
}
