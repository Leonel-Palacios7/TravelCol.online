'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { PartyPopper } from 'lucide-react';
import { fiestaDeHoy, fiestaPorId, hoyBogota, type Fiesta } from '@/lib/fiestas';
import { useIdioma, useT } from '@/components/preferencias/Preferencias';

const sinSuscripcion = () => () => {};
let cache: { clave: string; fiesta: Fiesta | null } | null = null;

/** Fiesta activa: la del día en Bogotá, o la que se pide para vista previa con ?fiesta=<id>. */
function leerFiesta(): Fiesta | null {
  const hoy = hoyBogota();
  const id = new URLSearchParams(window.location.search).get('fiesta');
  const clave = `${hoy}|${id ?? ''}`;
  if (cache?.clave !== clave) cache = { clave, fiesta: (id && fiestaPorId(id, hoy)) || fiestaDeHoy(hoy) };
  return cache.fiesta;
}

export function useFiestaActiva(): Fiesta | null {
  return useSyncExternalStore(sinSuscripcion, leerFiesta, () => null);
}

/** Guirnalda de papel picado con los colores de la fiesta. Solo decoración. */
export function Guirnalda({ colores, className = '' }: { colores: [string, string, string]; className?: string }) {
  const banderines = Array.from({ length: 28 }, (_, i) => i);
  return (
    <svg aria-hidden viewBox="0 0 1120 70" preserveAspectRatio="none" className={`pointer-events-none h-12 w-full sm:h-14 ${className}`}>
      <path d="M0 6 Q 560 40 1120 6" fill="none" stroke="rgb(255 255 255 / 0.7)" strokeWidth="2" />
      {banderines.map((i) => {
        const x = i * 40 + 20;
        const y = 6 + 34 * (1 - ((x - 560) / 560) ** 2) * 0.98;
        return (
          <path
            key={i}
            d={`M${x - 15} ${y} L${x + 15} ${y} L${x} ${y + 26} Z`}
            fill={colores[i % 3]}
            className="guirnalda-banderin"
            style={{ animationDelay: `${(i % 7) * 0.18}s`, transformOrigin: `${x}px ${y}px` }}
          />
        );
      })}
    </svg>
  );
}

interface Particula { x: number; y: number; vx: number; vy: number; vida: number; color: string; r: number }

/** Motor de fuegos artificiales sobre un <canvas>: partículas con gravedad que se desvanecen. */
function crearFuegos(c: HTMLCanvasElement) {
  let particulas: Particula[] = [];
  let animando = false;
  const cuadro = () => {
    const ctx = c.getContext('2d');
    if (!ctx) { animando = false; return; }
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'lighter';
    particulas = particulas.filter((p) => p.vida > 0);
    for (const p of particulas) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045; p.x += p.vx; p.y += p.vy; p.vida -= 0.012;
      ctx.globalAlpha = Math.max(p.vida, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (particulas.length) requestAnimationFrame(cuadro);
    else animando = false;
  };
  return (x: number, y: number, colores: readonly string[]) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const n = 70;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.2;
      const vel = (1.6 + Math.random() * 2.6) * dpr;
      particulas.push({ x: x * dpr, y: y * dpr, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vida: 0.9 + Math.random() * 0.3, color: colores[i % colores.length]!, r: (1.4 + Math.random() * 1.6) * dpr });
    }
    if (!animando) { animando = true; requestAnimationFrame(cuadro); }
  };
}

/**
 * Inicio de fiesta: guirnalda, aviso y fuegos artificiales. Se monta dentro del héroe (que debe
 * ser `relative`): un toque en el cielo (fuera de enlaces y botones) lanza fuegos con los colores
 * de la fecha. Con «reducir movimiento» activado no hay animación, solo la decoración.
 */
export function CieloDeFiesta() {
  const fiesta = useFiestaActiva();
  const idioma = useIdioma();
  const t = useT();
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = lienzo.current;
    const cielo = c?.parentElement;
    if (!fiesta || !c || !cielo) return;
    const fuegos = crearFuegos(c);
    const lanzar = (x: number, y: number) => fuegos(x, y, fiesta.colores);
    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = cielo.clientWidth * dpr; c.height = cielo.clientHeight * dpr;
    };
    ajustar();
    const alTocar = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('a, button, input, select, textarea, label, [role="button"]')) return;
      const r = cielo.getBoundingClientRect();
      lanzar(e.clientX - r.left, e.clientY - r.top);
    };
    window.addEventListener('resize', ajustar);
    cielo.addEventListener('click', alTocar);
    cielo.classList.add('cursor-fiesta');
    // Saludo inicial: tres fuegos escalonados.
    const w = cielo.clientWidth, h = cielo.clientHeight;
    const tiempos = [[0.25, 0.3, 400], [0.7, 0.22, 900], [0.5, 0.38, 1400]].map(([fx, fy, ms]) => window.setTimeout(() => lanzar(w * fx!, h * fy!), ms));
    return () => {
      window.removeEventListener('resize', ajustar);
      cielo.removeEventListener('click', alTocar);
      cielo.classList.remove('cursor-fiesta');
      tiempos.forEach(clearTimeout);
    };
  }, [fiesta]);

  if (!fiesta) return null;
  return (
    <>
      <canvas ref={lienzo} aria-hidden className="pointer-events-none absolute inset-0 z-[1] h-full w-full" />
      <Guirnalda colores={fiesta.colores} className="absolute inset-x-0 top-[68px] z-[2] sm:top-[76px]" />
      <div className="absolute inset-x-0 top-[124px] z-[3] flex justify-center px-4 sm:top-[136px]">
        <Link
          href="/fiestas"
          className="animate-subir inline-flex max-w-full items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-selva-900 shadow-suave ring-1 ring-white backdrop-blur hover:bg-white"
        >
          <PartyPopper className="h-4 w-4 shrink-0 text-naranja-600" aria-hidden />
          <span className="truncate">{t('Hoy: {fiesta}', { fiesta: fiesta.nombre[idioma] })}</span>
          <span className="hidden font-normal text-pizarra sm:inline">· {t('toca el cielo para celebrar')}</span>
        </Link>
      </div>
    </>
  );
}

/** Mapa vestido de fiesta: guirnalda y aviso sobre el mapa (el contenedor debe ser `relative`). */
export function MapaDeFiesta() {
  const fiesta = useFiestaActiva();
  const idioma = useIdioma();
  const t = useT();
  if (!fiesta) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[500]">
      <Guirnalda colores={fiesta.colores} className="h-9 sm:h-10" />
      <p className="mx-auto -mt-1 w-fit rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-selva-900 shadow">
        {t('Hoy: {fiesta}', { fiesta: fiesta.nombre[idioma] })}
      </p>
    </div>
  );
}
