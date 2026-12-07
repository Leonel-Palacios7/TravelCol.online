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
      // Navegadores muy antiguos: se muestra todo sin animación (sin tocar clases de React).
      document.documentElement.classList.remove('js');
      return;
    }
    // React compara la clase del HTML del servidor con la del cliente al hidratar. Si marcamos
    // `is-visible` en un elemento que React aún no hidrata (contenido que llega por streaming o
    // Suspense), sale el error "attributes didn't match". Por eso esperamos a que React tome el
    // nodo (le pone una propiedad `__reactFiber$…`) antes de cambiar su clase.
    const hidratado = (el: Element) => Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
    const marcar = (el: Element, intentos = 0) => {
      if (hidratado(el) || intentos > 180) {
        el.classList.add('is-visible');
        return;
      }
      requestAnimationFrame(() => marcar(el, intentos + 1));
    };
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            marcar(e.target);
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
