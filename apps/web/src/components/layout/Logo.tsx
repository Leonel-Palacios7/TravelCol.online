'use client';

import { useT } from '@/components/preferencias/Preferencias';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/**
 * Logotipo: sol, montañas y río + palabra TravelCol.
 * Al cargar, el sol sale detrás de las montañas y el río se dibuja (una sola vez, 1,2 s).
 * Al pasar el cursor, el sol suelta un halo suave y el río fluye. Sin giros ni rebotes:
 * el movimiento es corto y se apaga con prefers-reduced-motion (ver .logo-* en globals.css).
 */
export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  const t = useT();
  return (
    <Link href="/" className={cn('logo-marca group inline-flex items-center gap-2', className)} aria-label={t('TravelCol.online, ir al inicio')}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 overflow-visible" aria-hidden="true">
        <circle cx="26" cy="13" r="7" fill="#f28c38" className="logo-halo" />
        <circle cx="26" cy="13" r="7" fill="#f28c38" className="logo-sol" />
        <path d="M2 33 L14 16 L21 25 L26 19 L38 33 Z" fill={light ? '#ffffff' : '#17403c'} className="logo-montana" />
        <path d="M3 36.5 C9 33.5 13 39 20 36 S31 33.5 37 36.5" fill="none" stroke="#8c86d9" strokeWidth="2.4" strokeLinecap="round" pathLength={100} className="logo-rio" />
      </svg>
      <span className={cn('logo-texto inline-block text-xl font-bold tracking-tight', light ? 'text-white' : 'text-selva-900')}>
        Travel<span className="logo-col relative text-naranja-500">Col</span>
        <span className={cn('text-sm font-medium', light ? 'text-white/70' : 'text-pizarra')}>.online</span>
      </span>
    </Link>
  );
}
