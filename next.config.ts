import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // La app es 100% cliente detrás de un login (datos vía API con JWT),
  // así que no usamos Cache Components ni prerender de datos.
  output: 'standalone',
  // Presentación final del proyecto (HTML estático en public/presentacion.html)
  async rewrites() {
    return [{ source: '/presentacion', destination: '/presentacion.html' }];
  },
};

export default nextConfig;
