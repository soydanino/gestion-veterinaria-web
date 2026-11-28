'use client';
import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { SessionProvider } from '@/lib/session';
import { OverlayProvider } from '@/components/ui/overlay';
import { GsapHover } from '@/components/ui/anim';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={{ shouldRetryOnError: false }}>
      <SessionProvider>
        <OverlayProvider>
          <GsapHover />
          {children}
        </OverlayProvider>
      </SessionProvider>
    </SWRConfig>
  );
}
