'use client';

import { useEffect, useRef } from 'react';

const COLORES = ['#f28c38', '#ffd36b', '#8c86d9', '#d4eee3', '#ff9d8f', '#ffffff', '#f2b93b'];

interface Particula { x: number; y: number; vx: number; vy: number; vida: number; color: string; r: number }

/**
 * Modo fiesta del inicio: fuegos artificiales en un lienzo sobre el héroe. Al cargar lanza unos
 * pocos y luego cada toque en el cielo (fuera de enlaces y botones) lanza uno donde se tocó.
 * Con "reducir movimiento" no se anima: solo queda el aviso.
 */
export function CieloFiesta() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = lienzo.current;
    const seccion = canvas?.parentElement;
    if (!canvas || !seccion) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let particulas: Particula[] = [];
    let animando = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ajustar = () => {
      canvas.width = seccion.clientWidth * dpr;
      canvas.height = seccion.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ajustar();
    const explotar = (x: number, y: number) => {
      const base = COLORES[Math.floor(Math.random() * COLORES.length)]!;
      for (let i = 0; i < 70; i++) {
        const angulo = (Math.PI * 2 * i) / 70 + Math.random() * 0.2;
        const vel = 1.5 + Math.random() * 3.5;
        particulas.push({ x, y, vx: Math.cos(angulo) * vel, vy: Math.sin(angulo) * vel, vida: 1, color: Math.random() < 0.7 ? base : COLORES[i % COLORES.length]!, r: 1.6 + Math.random() * 1.6 });
      }
      if (!animando) animando = requestAnimationFrame(cuadro);
    };
    const cuadro = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particulas = particulas.filter((p) => p.vida > 0.02);
      for (const p of particulas) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.985;
        p.vida *= 0.972;
        ctx.globalAlpha = p.vida;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animando = particulas.length ? requestAnimationFrame(cuadro) : 0;
    };
    const alTocar = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('a, button, input, select, textarea, label, [role="tab"]')) return;
      const caja = seccion.getBoundingClientRect();
      explotar(e.clientX - caja.left, e.clientY - caja.top);
    };
    seccion.addEventListener('click', alTocar);
    window.addEventListener('resize', ajustar);
    const w = seccion.clientWidth;
    const iniciales = [
      window.setTimeout(() => explotar(w * 0.72, 140), 600),
      window.setTimeout(() => explotar(w * 0.86, 220), 1100),
      window.setTimeout(() => explotar(w * 0.6, 200), 1700),
    ];
    return () => {
      seccion.removeEventListener('click', alTocar);
      window.removeEventListener('resize', ajustar);
      iniciales.forEach(clearTimeout);
      cancelAnimationFrame(animando);
    };
  }, []);

  return (
    <>
      <canvas ref={lienzo} aria-hidden className="pointer-events-none absolute inset-0 z-[1] h-full w-full" data-testid="cielo-fiesta" />
    </>
  );
}
