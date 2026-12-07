import Link from 'next/link';
import { cn } from '@/lib/cn';

/** Logotipo: sol, montañas y río + palabra TravelCol. */
export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn('group inline-flex items-center gap-2', className)} aria-label="TravelCol.online, ir al inicio">
      <svg viewBox="0 0 40 40" className="h-9 w-9 transition-transform duration-500 group-hover:-rotate-6" aria-hidden="true">
        <circle cx="26" cy="13" r="7" fill="#f28c38" className="origin-[26px_13px] transition-transform duration-500 group-hover:scale-110" />
        <path d="M2 33 L14 16 L21 25 L26 19 L38 33 Z" fill={light ? '#ffffff' : '#17403c'} />
        <path d="M3 36.5 C9 33.5 13 39 20 36 S31 33.5 37 36.5" fill="none" stroke="#8c86d9" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className={cn('text-xl font-bold tracking-tight', light ? 'text-white' : 'text-selva-900')}>
        Travel<span className="text-naranja-500">Col</span>
        <span className={cn('text-sm font-medium', light ? 'text-white/70' : 'text-pizarra')}>.online</span>
      </span>
    </Link>
  );
}
