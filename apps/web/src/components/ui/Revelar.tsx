'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Animaciones de revelado al hacer scroll para todo elemento con [data-revelar].
 * Mejora progresiva: solo se oculta (clase .por-revelar) lo que este componente está observando
 * y que todavía está fuera de pantalla. Sin JavaScript, con "reducir movimiento" o en contenido
 * que llega después, todo se ve normal y completo.
 */
export function Revelar() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.remove('por-revelar');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    );
    const vh = window.innerHeight;
    document.querySelectorAll<HTMLElement>('[data-revelar]').forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) return; // ya visible: no animar ni parpadear
      n.classList.add('por-revelar');
      io.observe(n);
    });
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
