'use client';

import { useEffect } from 'react';

/**
 * Si el navegador muestra una página privada desde su caché "atrás/adelante" (bfcache), por ejemplo
 * después de cerrar sesión, se recarga para que el servidor vuelva a verificar la sesión y, si ya no
 * existe, mande a iniciar sesión.
 */
export function GuardiaSesion() {
  useEffect(() => {
    const alMostrar = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', alMostrar);
    return () => window.removeEventListener('pageshow', alMostrar);
  }, []);
  return null;
}
