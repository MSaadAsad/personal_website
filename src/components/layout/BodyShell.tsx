'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { preload } from 'react-dom';
import { cn } from '@/lib/utils';
import backgrounds from '@/generated/background-images.json';

const homeBackground = backgrounds['/assets/homepage-background.webp'].src;
const siteBackground = backgrounds['/assets/site-background.webp'].src;

export function BodyShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  preload(isHome ? homeBackground : siteBackground, {
    as: 'image',
    fetchPriority: 'high',
  });

  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType ?? '')) return;

    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const warmBackground = () => {
      const image = new Image();
      image.fetchPriority = 'low';
      image.decoding = 'async';
      image.src = isHome ? siteBackground : homeBackground;
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(warmBackground);
      } else {
        timeoutId = window.setTimeout(warmBackground, 1000);
      }
    };

    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    return () => {
      window.removeEventListener('load', schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [isHome]);

  return (
    <div
      className="min-h-screen"
      style={isHome ? {
        backgroundImage: `url('${homeBackground}')`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'top center',
        backgroundColor: 'rgba(226, 225, 221, 0.9)',
        backgroundBlendMode: 'multiply',
      } : undefined}
    >
      <div className={cn(!isHome && 'grid-overlay', 'min-h-screen')} style={!isHome ? { backgroundImage: `url('${siteBackground}')` } : undefined}>
        {children}
      </div>
    </div>
  );
}
