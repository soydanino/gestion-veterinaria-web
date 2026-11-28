import type { Metadata, Viewport } from 'next';
import { Rubik, Nunito_Sans } from 'next/font/google';
import '@phosphor-icons/web/regular';
import '@phosphor-icons/web/bold';
import '@phosphor-icons/web/duotone';
import '@phosphor-icons/web/fill';
import './globals.css';
import { Providers } from './providers';

const rubik = Rubik({ subsets: ['latin'], variable: '--font-rubik', weight: ['400', '500', '600', '700'] });
const nunito = Nunito_Sans({ subsets: ['latin'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Gestión Veterinaria',
  description: 'Sistema de información para clínica veterinaria: mascotas, citas, historia clínica, inventario y ventas.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#133A38',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${rubik.variable} ${nunito.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
