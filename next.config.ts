import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // La app es 100% cliente detrás de un login (datos vía API con JWT),
  // así que no usamos Cache Components ni prerender de datos.
  output: 'standalone',
};

export default nextConfig;
