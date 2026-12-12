import Link from 'next/link';
import { cn } from '@/lib/cn';
import { getTr } from '@/lib/i18n/server';

/**
 * Logotipo: sol, montañas y río + palabra TravelCol.
 * Animación sobria (ver .logo-tc en globals.css): al pasar el cursor o enfocar con teclado el sol
 * sube con un brillo suave, el río fluye y «Col» se subraya; respeta «reducir movimiento».
 */
export async function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  const tr = await getTr();
  return (
    <Link href="/" className={cn('logo-tc group inline-flex min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg sm:gap-2', className)} aria-label={tr("TravelCol.online, ir al inicio", "TravelCol.online, go to home")}>
      <span className="logo-marca relative grid h-8 w-8 shrink-0 place-items-center sm:h-9 sm:w-9">
        <svg viewBox="0 0 40 40" className="h-8 w-8 overflow-visible sm:h-9 sm:w-9" aria-hidden="true">
          <circle className="logo-halo" cx="26" cy="13" r="7" fill="#f28c38" />
          <circle className="logo-sol" cx="26" cy="13" r="7" fill="#f28c38" />
          <path className="logo-montana" d="M2 33 L14 16 L21 25 L26 19 L38 33 Z" fill={light ? '#ffffff' : '#17403c'} />
          <path className="logo-rio" d="M3 36.5 C9 33.5 13 39 20 36 S31 33.5 37 36.5" fill="none" stroke="#8c86d9" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      <span className={cn('text-lg font-bold tracking-tight sm:text-xl', light ? 'text-white' : 'text-selva-900')}>
        Travel<span className="logo-col relative text-naranja-500">Col</span>
        <span className={cn('logo-dominio hidden text-sm font-medium min-[400px]:inline', light ? 'text-white/70' : 'text-pizarra')}>.online</span>
      </span>
    </Link>
  );
}
