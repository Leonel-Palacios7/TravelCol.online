'use client';

import { useSyncExternalStore } from 'react';
import { api } from '@/lib/api-client';

/**
 * Contador de conversaciones sin leer, compartido por todos los indicadores de la página.
 * Se consulta al montar y cada minuto mientras haya alguien escuchando.
 */
let valor = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const oyentes = new Set<() => void>();

export function refrescarNoLeidos() {
  api<{ unread: number }>('/me/conversations/unread-count')
    .then((r) => { if (r.unread !== valor) { valor = r.unread; oyentes.forEach((o) => o()); } })
    .catch(() => {});
}

function suscribir(cb: () => void) {
  oyentes.add(cb);
  if (oyentes.size === 1) {
    refrescarNoLeidos();
    timer = setInterval(refrescarNoLeidos, 60_000);
  }
  return () => {
    oyentes.delete(cb);
    if (!oyentes.size && timer) { clearInterval(timer); timer = null; }
  };
}

export const useMensajesNoLeidos = () => useSyncExternalStore(suscribir, () => valor, () => 0);
