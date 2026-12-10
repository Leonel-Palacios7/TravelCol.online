'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useT } from '@/lib/i18n/cliente';

type Tema = 'light' | 'dark';

const oyentes = new Set<() => void>();
function suscribir(cb: () => void) {
  oyentes.add(cb);
  return () => oyentes.delete(cb);
}
const leer = (): Tema => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function aplicarTema(tema: Tema) {
  const d = document.documentElement;
  d.classList.add('cambiando-tema');
  d.dataset.theme = tema;
  try {
    localStorage.setItem('tc_tema', tema === 'dark' ? 'oscuro' : 'claro');
  } catch {
    /* modo privado: solo dura esta visita */
  }
  window.setTimeout(() => d.classList.remove('cambiando-tema'), 400);
  oyentes.forEach((cb) => cb());
}

/** Botón de modo claro / oscuro. La elección se guarda en este navegador. */
export function ThemeToggle({ light = false, conTexto = false }: { light?: boolean; conTexto?: boolean }) {
  const tema = useSyncExternalStore(suscribir, leer, () => 'light' as Tema);
  const t = useT().tema;
  const oscuro = tema === 'dark';
  const etiqueta = oscuro ? t.activarClaro : t.activarOscuro;
  return (
    <button
      type="button"
      onClick={() => aplicarTema(oscuro ? 'light' : 'dark')}
      aria-label={conTexto ? undefined : etiqueta}
      title={etiqueta}
      data-testid="cambiar-tema"
      className={`inline-flex items-center gap-2 rounded-full p-2 transition-colors ${light ? 'text-white hover:bg-white/15' : 'text-selva-900 hover:bg-naranja-50'}`}
    >
      {oscuro ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
      {conTexto && <span className="text-sm font-medium">{oscuro ? t.claro : t.oscuro}</span>}
    </button>
  );
}
