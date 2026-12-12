'use client';

import { useEffect, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';

const VISTO = 'tc_splash_visto';
const MINIMO_MS = 900;

/**
 * Pantalla de precarga de la primera visita de la sesión.
 *
 * - Se pinta desde el HTML del servidor, así que aparece antes que cualquier otra cosa.
 * - Se retira cuando la página terminó de cargar (con un mínimo para que la animación se lea).
 * - Si JavaScript falla, el CSS la retira solo a los ~3 s (.splash en globals.css).
 * - En visitas siguientes de la misma sesión no se muestra (clase sin-splash puesta antes de pintar).
 * - Es decorativa: aria-hidden, y el contenido real ya está en el DOM para lectores y buscadores.
 */
export function Splash() {
  const tr = useTr();
  const [listo, setListo] = useState(false);
  const [fuera, setFuera] = useState(false);

  useEffect(() => {
    const inicio = performance.now();
    let t1: ReturnType<typeof setTimeout> | undefined;
    let t2: ReturnType<typeof setTimeout> | undefined;
    const terminar = () => {
      const espera = Math.max(0, MINIMO_MS - (performance.now() - inicio));
      t1 = setTimeout(() => {
        setListo(true);
        try {
          sessionStorage.setItem(VISTO, '1');
        } catch {
          // Modo privado sin almacenamiento: se mostrará de nuevo, no pasa nada.
        }
        t2 = setTimeout(() => setFuera(true), 700);
      }, espera);
    };
    if (document.readyState === 'complete') terminar();
    else window.addEventListener('load', terminar, { once: true });
    return () => {
      window.removeEventListener('load', terminar);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (fuera) return null;
  return (
    <div className="splash" data-done={listo} aria-hidden="true">
      <div className="flex max-w-[90vw] flex-col items-center gap-5 px-4 text-selva-900">
        <svg viewBox="0 0 40 40" className="h-24 w-24">
          <circle className="splash-sol" cx="26" cy="13" r="7" fill="#f28c38" />
          <path className="splash-montana" d="M2 33 L14 16 L21 25 L26 19 L38 33" fill="none" stroke="#17403c" strokeWidth="2" strokeLinejoin="round" />
          <path className="splash-montana" d="M3 36.5 C9 33.5 13 39 20 36 S31 33.5 37 36.5" fill="none" stroke="#8c86d9" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <p className="splash-texto text-center">
          <span className="block text-3xl font-bold tracking-tight">
            Travel<span className="text-naranja-600">Col</span>
          </span>
          <span className="font-script text-2xl text-naranja-700">{tr('Tu próximo destino te espera', 'Your next destination awaits')}</span>
        </p>
        <span className="h-1 w-40 overflow-hidden rounded-full bg-white/70">
          <span className="splash-barra block h-full w-full rounded-full bg-gradient-to-r from-naranja-300 via-naranja-500 to-anil-500" />
        </span>
      </div>
    </div>
  );
}
