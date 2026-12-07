import Link from 'next/link';
import { cn } from '@/lib/cn';

/** Isotipo: sol naranja sobre montañas y una ola menta (paleta "Durazno pastel"). */
export function LogoMark({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('h-9 w-9', className)} aria-hidden="true">
      <circle cx="26" cy="13" r="7" fill="#f4803f" />
      <path d="M2 33 L14 15 L21 24 L26 18 L38 33 Z" fill={light ? '#ffffff' : '#3d2f48'} />
      <path d="M2 35.5 C 8 32.5, 14 38.5, 20 35.5 S 32 32.5, 38 35.5" fill="none" stroke="#4cb592" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn('group inline-flex items-center gap-2', className)} aria-label="TravelCol.online, ir al inicio">
      <LogoMark light={light} className="transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105" />
      <span className={cn('text-xl font-bold tracking-tight', light ? 'text-white' : 'text-ciruela-900')}>
        Travel<span className={light ? 'text-naranja-300' : 'text-naranja-600'}>Col</span>
        <span className={cn('text-sm font-medium', light ? 'text-white/70' : 'text-pizarra')}>.online</span>
      </span>
    </Link>
  );
}
