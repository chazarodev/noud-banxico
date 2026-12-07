// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/indicadores',
  cacheMaxMemorySize: 0, // el caché de páginas e imágenes se guarda en disco, no en RAM
  // El type check del build ignora las pruebas (Vitest y happy-dom duplican la memoria que usa)
  typescript: { tsconfigPath: 'tsconfig.build.json' },
};

export default nextConfig;