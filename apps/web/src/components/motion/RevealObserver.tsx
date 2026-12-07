'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Activa las animaciones de aparición: cualquier elemento con la clase `reveal` se muestra con
 * una transición cuando entra en pantalla. Un solo IntersectionObserver para todo el sitio.
 *
 * Uso en componentes de servidor: `<section className="reveal" data-reveal="left"
 * style={{ '--reveal-delay': '120ms' }}>`. Variantes: (por defecto) subir, left, right, zoom.
 */
export function RevealObserver() {
  const ruta = usePathname();

  useEffect(() => {
    const pendientes = document.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      pendientes.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    pendientes.forEach((el) => io.observe(el));
    // Contenido que llega después (Suspense, paginación, filtros): también se observa.
    const mo = new MutationObserver((cambios) => {
      for (const c of cambios) {
        c.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches('.reveal:not(.is-visible)')) io.observe(n);
          n.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)').forEach((el) => io.observe(el));
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [ruta]);

  return null;
}
