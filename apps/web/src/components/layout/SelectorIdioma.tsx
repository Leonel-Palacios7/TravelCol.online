'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Languages } from 'lucide-react';
import { COOKIE_IDIOMA, type Idioma } from '@/lib/i18n/idioma';
import { useIdioma, useT } from '@/lib/i18n/cliente';

/** Cambia entre español e inglés. Se guarda en una cookie por un año y se recarga la vista. */
export function SelectorIdioma({ light = false }: { light?: boolean }) {
  const idioma = useIdioma();
  const t = useT();
  const router = useRouter();
  const [cargando, iniciar] = useTransition();
  const otro: Idioma = idioma === 'es' ? 'en' : 'es';
  const cambiar = () => {
    document.cookie = `${COOKIE_IDIOMA}=${otro}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = otro === 'en' ? 'en' : 'es-CO';
    iniciar(() => router.refresh());
  };
  return (
    <button
      type="button"
      onClick={cambiar}
      disabled={cargando}
      lang={otro}
      aria-label={`${otro.toUpperCase()}: ${t.idioma.cambiar} (${otro === "en" ? "English" : "Español"})`}
      title={otro === 'en' ? 'English' : 'Español'}
      data-testid="cambiar-idioma"
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${light ? 'text-white hover:bg-white/15' : 'text-selva-900 hover:bg-naranja-50'}`}
    >
      <Languages className="h-4 w-4" aria-hidden />
      {otro.toUpperCase()}
    </button>
  );
}
