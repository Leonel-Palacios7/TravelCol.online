'use client';

import { useRouter } from 'next/navigation';
import { useSyncExternalStore, useTransition } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';
import { COOKIE_IDIOMA, type Idioma } from '@/lib/i18n/core';
import { useIdioma, useT } from './Preferencias';

function guardarIdioma(i: Idioma) {
  document.cookie = `${COOKIE_IDIOMA}=${i}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = i === 'en' ? 'en' : 'es-CO';
}

/**
 * Cambia el idioma de toda la página: guarda la cookie un año y vuelve a pedir la página al
 * servidor. `compacto` muestra un solo botón con el otro idioma (cabecera); si no, ES | EN.
 */
export function SelectorIdioma({ light = false, compacto = false, className }: { light?: boolean; compacto?: boolean; className?: string }) {
  const idioma = useIdioma();
  const t = useT();
  const router = useRouter();
  const [pendiente, start] = useTransition();
  const elegir = (i: Idioma) => {
    if (i === idioma) return;
    guardarIdioma(i);
    start(() => router.refresh());
  };
  if (compacto) {
    const otro: Idioma = idioma === 'es' ? 'en' : 'es';
    const etiqueta = otro === 'en' ? t('View in English') : t('Ver en español');
    return (
      <button
        type="button"
        lang={otro}
        onClick={() => elegir(otro)}
        aria-label={etiqueta}
        title={etiqueta}
        aria-busy={pendiente || undefined}
        className={cn(
          'grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-1.5 text-xs font-bold uppercase ring-1 transition-colors',
          light ? 'text-white ring-white/30 hover:bg-white/15' : 'text-selva-900 ring-selva-900/15 hover:bg-naranja-50',
          pendiente && 'opacity-60',
          className,
        )}
      >
        {otro}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={t('Idioma')}
      aria-busy={pendiente || undefined}
      className={cn(
        'inline-flex shrink-0 items-center rounded-full p-0.5 text-xs font-semibold ring-1',
        light ? 'ring-white/30' : 'ring-selva-900/15',
        pendiente && 'opacity-60',
        className,
      )}
    >
      {(['es', 'en'] as const).map((i) => (
        <button
          key={i}
          type="button"
          lang={i}
          onClick={() => elegir(i)}
          aria-pressed={idioma === i}
          title={i === 'es' ? t('Español') : t('English')}
          className={cn(
            'rounded-full px-2.5 py-1 uppercase transition-colors',
            idioma === i ? 'bg-naranja-500 text-tinta' : light ? 'text-white/85 hover:text-white' : 'text-selva-900 hover:text-naranja-700',
          )}
        >
          {i === 'es' ? t('Español') : t('English')}
        </button>
      ))}
    </div>
  );
}

const CLAVE_TEMA = 'tc_tema';
const oyentes = new Set<() => void>();
function suscribir(f: () => void) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}
const esOscuro = () => document.documentElement.classList.contains('oscuro');

/** Alterna modo claro / oscuro. El script inicial del layout aplica la elección antes de pintar. */
export function SelectorTema({ light = false, className }: { light?: boolean; className?: string }) {
  const t = useT();
  const oscuro = useSyncExternalStore(suscribir, esOscuro, () => false);
  const alternar = () => {
    const nuevo = !esOscuro();
    document.documentElement.classList.toggle('oscuro', nuevo);
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo ? 'oscuro' : 'claro');
    } catch {}
    oyentes.forEach((f) => f());
  };
  const etiqueta = oscuro ? t('Cambiar a modo claro') : t('Cambiar a modo oscuro');
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={etiqueta}
      title={etiqueta}
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors',
        light ? 'text-white hover:bg-white/15' : 'text-selva-900 hover:bg-naranja-50',
        className,
      )}
    >
      {oscuro ? <Sun className="h-[18px] w-[18px]" aria-hidden /> : <Moon className="h-[18px] w-[18px]" aria-hidden />}
    </button>
  );
}
