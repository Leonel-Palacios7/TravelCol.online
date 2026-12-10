'use client';

import { useEffect } from 'react';
import { api } from '@/lib/api-client';

/**
 * Cuenta la visita a la ficha y los clics en botones marcados con data-track
 * (whatsapp, call, directions, website). Solo suma números por día: no guarda quién fue.
 */
export function RegistroVisitas({ slug }: { slug: string }) {
  useEffect(() => {
    const enviar = (kind: string) => void api(`/businesses/${encodeURIComponent(slug)}/track`, { body: { kind } }).catch(() => undefined);
    const clave = `tc_visto_${slug}`;
    // Una visita por pestaña y ficha (recargar no la vuelve a contar).
    if (!sessionStorage.getItem(clave)) {
      sessionStorage.setItem(clave, '1');
      enviar('view');
    }
    const alClic = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-track]');
      const kind = el?.dataset.track;
      if (kind) enviar(kind);
    };
    document.addEventListener('click', alClic);
    return () => document.removeEventListener('click', alClic);
  }, [slug]);
  return null;
}
