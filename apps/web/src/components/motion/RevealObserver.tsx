'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** React marca cada nodo del DOM que ya hidrató con una propiedad interna `__reactFiber$…`. */
function hidratado(el: Element) {
  return Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
}

/**
 * Activa las animaciones de aparición: cualquier elemento con la clase `reveal` se muestra cuando
 * entra en pantalla. Un solo IntersectionObserver para todo el sitio.
 *
 * La clase `is-visible` solo se agrega cuando React ya hidrató ese elemento: si el contenido llega
 * por streaming y aún no está hidratado, se reintenta un momento después. Así nunca cambia un
 * atributo antes de la hidratación (evita el error "attributes didn't match").
 *
 * Uso en componentes de servidor: `<section className="reveal" data-reveal="left"
 * style={{ '--reveal-delay': '120ms' }}>`. Variantes: (por defecto) subir, left, right, zoom.
 */
export function RevealObserver() {
  const ruta = usePathname();

  useEffect(() => {
    const vistos = new WeakSet<Element>();
    const timers = new Set<number>();

    const mostrar = (el: HTMLElement, intentos = 0) => {
      if (vistos.has(el)) return;
      // Hasta ~5 s esperando la hidratación; después se muestra igual para no dejar nada oculto.
      if (!hidratado(el) && intentos < 40) {
        const t = window.setTimeout(() => {
          timers.delete(t);
          mostrar(el, intentos + 1);
        }, 120);
        timers.add(t);
        return;
      }
      vistos.add(el);
      el.classList.add('is-visible');
    };

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll<HTMLElement>('.reveal').forEach((el) => mostrar(el));
      return;
    }
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            mostrar(e.target as HTMLElement);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    const observar = (el: HTMLElement) => {
      if (!vistos.has(el) && !el.classList.contains('is-visible')) io.observe(el);
    };
    document.querySelectorAll<HTMLElement>('.reveal').forEach(observar);
    // Contenido que llega después (Suspense, paginación, filtros): también se observa.
    const mo = new MutationObserver((cambios) => {
      for (const c of cambios) {
        c.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches('.reveal')) observar(n);
          n.querySelectorAll<HTMLElement>('.reveal').forEach(observar);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      timers.forEach((t) => clearTimeout(t));
    };
  }, [ruta]);

  return null;
}
