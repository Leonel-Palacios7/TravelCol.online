'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

/** Selector Ingresar / Crear cuenta con indicador deslizante. */
export function AuthTabs() {
  const ruta = usePathname();
  const registro = ruta.startsWith('/registro');
  if (!ruta.startsWith('/registro') && !ruta.startsWith('/ingresar')) return null;
  return (
    <nav aria-label="Acceso" className="relative mb-8 grid grid-cols-2 rounded-full bg-arena p-1 text-sm font-semibold">
      <span
        aria-hidden
        className={cn('absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm transition-transform duration-500 ease-[var(--ease-viaje)]', registro && 'translate-x-full')}
      />
      <Link href="/ingresar" aria-current={!registro ? 'page' : undefined} className={cn('relative z-10 rounded-full py-2 text-center transition-colors', !registro ? 'text-selva-900' : 'text-pizarra hover:text-selva-900')}>
        Ingresar
      </Link>
      <Link href="/registro" aria-current={registro ? 'page' : undefined} className={cn('relative z-10 rounded-full py-2 text-center transition-colors', registro ? 'text-selva-900' : 'text-pizarra hover:text-selva-900')}>
        Crear cuenta
      </Link>
    </nav>
  );
}
