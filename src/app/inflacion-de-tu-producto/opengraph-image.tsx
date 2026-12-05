import { imagenOg, tamanoOg, tipoOg } from '@/lib/og';

export const size = tamanoOg;
export const contentType = tipoOg;
export const alt = '¿Cuánto debería costar tu gansito? Calculadora de inflación por producto';

export default function Imagen() {
  return imagenOg({
    etiqueta: 'Calculadora de inflación',
    titulo: '¿Cuánto debería costar tu gansito?',
    detalle: 'Lo que pagas hoy contra lo que costaría si Banxico hubiera cumplido su meta de 3 %',
  });
}