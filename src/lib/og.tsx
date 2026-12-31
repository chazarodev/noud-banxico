import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// Plantilla de las imágenes para compartir (Open Graph): 1200×630, colores de Noud XML.
// Satori (el motor de next/og) solo admite flexbox: todo div con varios hijos lleva display: 'flex'.
export const tamanoOg = { width: 1200, height: 630 };
export const tipoOg = 'image/png';

// Colores de serie del modo claro (los mismos de --serie-1..4 en globals.css y de las gráficas).
export const coloresOg = { verde: '#1f9a63', terracota: '#d9663f', indigo: '#5d5abf', ocre: '#ae8210' };

// Tipografías de la guía de marca. Satori no lee las de next/font: necesita los archivos .woff.
const leerFuente = (archivo: string) => readFile(join(process.cwd(), 'src/assets/fonts', archivo));
const fuentes = Promise.all([
  leerFuente('fraunces-latin-600-normal.woff'),
  leerFuente('inter-latin-400-normal.woff'),
  leerFuente('inter-latin-600-normal.woff'),
]);

export type CifraOg = { etiqueta: string; valor: string; color: string };
type Datos = { etiqueta: string; titulo: string; valor?: string; detalle?: string; cifras?: CifraOg[]; sello?: string };

export async function imagenOg({ etiqueta, titulo, valor, detalle, cifras, sello = 'Datos oficiales de Banxico' }: Datos) {
  const [fraunces, inter, interSemiBold] = await fuentes;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#FAF9F6',
          color: '#1F2147',
          fontFamily: 'Inter',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="56" height="56" viewBox="2 2 60 60">
            <path d="M14 50V32A18 18 0 0 1 50 32V50" fill="none" stroke="#5C608A" strokeWidth="7" strokeLinecap="round" />
            <circle cx="14" cy="50" r="9.5" fill="#80BFA2" />
            <circle cx="50" cy="50" r="9.5" fill="#80BFA2" />
            <circle cx="32" cy="14" r="10" fill="#5D5ABF" />
          </svg>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 30 }}>
            <span style={{ fontFamily: 'Fraunces', fontWeight: 600, fontSize: 42 }}>noudxml</span>
            <span style={{ color: '#5C608A', marginLeft: 12, marginTop: 4 }}>· Indicadores</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 28, color: '#2F6B4F', fontWeight: 600 }}>{etiqueta}</div>
          <div style={{ display: 'flex', fontFamily: 'Fraunces', fontSize: valor ? 52 : 68, fontWeight: 600, lineHeight: 1.1, marginTop: 8 }}>{titulo}</div>
          {valor && <div style={{ display: 'flex', fontSize: 120, fontWeight: 600, marginTop: 12 }}>{valor}</div>}
          {detalle && <div style={{ display: 'flex', fontSize: 30, color: '#5C608A', marginTop: 12 }}>{detalle}</div>}
          {cifras && cifras.length > 0 && (
            <div style={{ display: 'flex', gap: 20, marginTop: 28 }}>
              {cifras.map((c) => (
                <div
                  key={c.etiqueta}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    background: '#FFFFFF',
                    border: '2px solid #E4E2EC',
                    borderTop: `8px solid ${c.color}`,
                    borderRadius: 16,
                    padding: '18px 22px',
                  }}
                >
                  <div style={{ display: 'flex', fontSize: 24, color: '#5C608A' }}>{c.etiqueta}</div>
                  <div style={{ display: 'flex', fontSize: 46, fontWeight: 600, marginTop: 6 }}>{c.valor}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, color: '#5C608A' }}>
          <div style={{ display: 'flex' }}>noudxml.com/indicadores</div>
          <div style={{ display: 'flex', background: '#80BFA2', color: '#1F2147', padding: '10px 22px', borderRadius: 16, fontWeight: 600 }}>
            {sello}
          </div>
        </div>
      </div>
    ),
    {
      ...tamanoOg,
      fonts: [
        { name: 'Fraunces', data: fraunces, weight: 600, style: 'normal' },
        { name: 'Inter', data: inter, weight: 400, style: 'normal' },
        { name: 'Inter', data: interSemiBold, weight: 600, style: 'normal' },
      ],
    },
  );
}