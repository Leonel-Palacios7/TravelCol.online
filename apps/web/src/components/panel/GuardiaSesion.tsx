'use client';

import { useEffect } from 'react';

/**
 * Control de seguridad de las áreas privadas: si la sesión ya no existe (por ejemplo, cerró sesión
 * y volvió con la flecha «atrás» del navegador), nunca se muestra la página guardada en caché:
 * se manda a iniciar sesión.
 */
export function GuardiaSesion() {
  useEffect(() => {
    let vivo = true;
    const revisar = async () => {
      try {
        const r = await fetch('/api/v1/users/me', { credentials: 'same-origin', cache: 'no-store' });
        if (vivo && (r.status === 401 || r.status === 403)) {
          window.location.replace(`/ingresar?next=${encodeURIComponent(window.location.pathname)}`);
        }
      } catch {
        // Sin conexión: no se decide nada.
      }
    };
    const alMostrar = (e: PageTransitionEvent) => { if (e.persisted) void revisar(); };
    const alVolver = () => void revisar();
    void revisar();
    window.addEventListener('pageshow', alMostrar);
    window.addEventListener('popstate', alVolver);
    return () => {
      vivo = false;
      window.removeEventListener('pageshow', alMostrar);
      window.removeEventListener('popstate', alVolver);
    };
  }, []);
  return null;
}
