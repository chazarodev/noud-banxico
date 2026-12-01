import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = 'Calculadora de declaración mensual: RESICO y plataformas digitales';

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Calculadora gratis 2026',
    titulo: '¿Cuánto pagas el día 17 en RESICO o por apps?',
    detalle: 'Uber, DiDi, Rappi, Airbnb y Mercado Libre: ISR e IVA descontando tus retenciones',
  });
}