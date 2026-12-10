'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';

/** Iniciales (máx. 2) para cuando no hay foto. */
export function iniciales(nombre: string) {
  return nombre.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || '·';
}

/** Foto de perfil redonda; sin foto muestra las iniciales sobre durazno. */
/** Solo se aceptan rutas de la propia API de medios: nunca otra URL (ni blob:, data: o javascript:). */
const RUTA_SEGURA = /^\/api\/v1\/media\/public\/avatars\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;

export function Avatar({ nombre, url: urlRecibida, size = 40, className }: { nombre: string; url?: string | null; size?: number; className?: string }) {
  const [fallo, setFallo] = useState<string | null>(null);
  const segura = urlRecibida && RUTA_SEGURA.test(urlRecibida) ? urlRecibida : null;
  // Si el archivo ya no existe, se vuelve a las iniciales en vez de mostrar una imagen rota.
  const url = segura && fallo !== segura ? segura : null;
  const estilo = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  return url ? (
    <img src={url} alt="" width={size} height={size} style={estilo} className={cn('shrink-0 rounded-full bg-arena object-cover', className)} data-testid="avatar" onError={() => setFallo(url)} ref={(img) => { if (img?.complete && img.naturalWidth === 0) setFallo(url); }} />
  ) : (
    <span aria-hidden style={estilo} className={cn('grid shrink-0 place-items-center rounded-full bg-naranja-100 font-bold text-naranja-800', className)} data-testid="avatar-iniciales">
      {iniciales(nombre)}
    </span>
  );
}
