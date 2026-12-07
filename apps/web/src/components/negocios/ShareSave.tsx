'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Heart, Share2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Compartir y guardar (estilo Airbnb). Los guardados viven en este navegador (localStorage), así
 * que funcionan sin iniciar sesión; también se registran los negocios vistos recientemente.
 */
export interface ItemGuardado {
  slug: string;
  nombre: string;
  categoria: string;
  municipio: string;
}

const CLAVE_GUARDADOS = 'tc_guardados';
const CLAVE_VISTOS = 'tc_vistos';
const EVENTO = 'tc-guardados';

function leer(clave: string): ItemGuardado[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave) ?? '[]');
    return Array.isArray(v) ? (v as ItemGuardado[]).filter((x) => x && typeof x.slug === 'string').slice(0, 60) : [];
  } catch {
    return [];
  }
}
function escribir(clave: string, items: ItemGuardado[]) {
  try {
    localStorage.setItem(clave, JSON.stringify(items.slice(0, 60)));
  } catch {
    /* almacenamiento lleno o bloqueado: no es crítico */
  }
  window.dispatchEvent(new Event(EVENTO));
}

// useSyncExternalStore necesita un valor estable entre llamadas: se cachea por contenido.
const cache = new Map<string, { raw: string; items: ItemGuardado[] }>();
function snapshot(clave: string) {
  const raw = typeof localStorage === 'undefined' ? '[]' : (localStorage.getItem(clave) ?? '[]');
  const c = cache.get(clave);
  if (c && c.raw === raw) return c.items;
  const items = leer(clave);
  cache.set(clave, { raw, items });
  return items;
}
const VACIO: ItemGuardado[] = [];
function suscribir(cb: () => void) {
  window.addEventListener(EVENTO, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener('storage', cb);
  };
}
/** En el servidor (y en la hidratación) la lista está vacía; luego se lee del navegador. */
export function useLista(clave: 'guardados' | 'vistos') {
  const k = clave === 'guardados' ? CLAVE_GUARDADOS : CLAVE_VISTOS;
  return useSyncExternalStore(suscribir, () => snapshot(k), () => VACIO);
}

export function SaveButton({ item, className, variant = 'pill' }: { item: ItemGuardado; className?: string; variant?: 'pill' | 'icon' }) {
  const guardados = useLista('guardados');
  const activo = guardados.some((g) => g.slug === item.slug);
  const alternar = () => {
    const actual = leer(CLAVE_GUARDADOS);
    escribir(CLAVE_GUARDADOS, activo ? actual.filter((g) => g.slug !== item.slug) : [item, ...actual.filter((g) => g.slug !== item.slug)]);
  };
  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={activo}
      aria-label={activo ? `Quitar ${item.nombre} de guardados` : `Guardar ${item.nombre}`}
      className={cn(
        variant === 'icon'
          ? 'z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-110'
          : 'btn border border-selva-900/10 bg-white text-selva-900 hover:border-naranja-400 hover:bg-naranja-50',
        className,
      )}
    >
      <Heart className={cn('h-4 w-4 transition', activo ? 'scale-110 fill-coral-500 text-coral-500' : 'text-selva-900')} aria-hidden />
      {variant === 'pill' && (activo ? 'Guardado' : 'Guardar')}
    </button>
  );
}

export function ShareButton({ titulo, texto, className }: { titulo: string; texto: string; className?: string }) {
  const [copiado, setCopiado] = useState(false);
  const compartir = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: titulo, text: texto, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      /* el usuario canceló */
    }
  };
  return (
    <button type="button" onClick={compartir} className={cn('btn border border-selva-900/10 bg-white text-selva-900 hover:border-naranja-400 hover:bg-naranja-50', className)}>
      {copiado ? <Check className="h-4 w-4 text-selva-700" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{copiado ? 'Enlace copiado' : 'Compartir'}</span>
    </button>
  );
}

/** Registra la visita en "vistos recientemente" (máx. 12). No pinta nada. */
export function TrackView({ item }: { item: ItemGuardado }) {
  useEffect(() => {
    const actual = leer(CLAVE_VISTOS).filter((v) => v.slug !== item.slug);
    escribir(CLAVE_VISTOS, [item, ...actual].slice(0, 12));
  }, [item]);
  return null;
}

/** Lista compacta de guardados o vistos; no muestra nada si está vacía. */
export function ListaNegocios({ tipo, titulo, excluir }: { tipo: 'guardados' | 'vistos'; titulo: string; excluir?: string }) {
  const items = useLista(tipo).filter((i) => i.slug !== excluir);
  if (items.length === 0) return null;
  return (
    <section aria-label={titulo} className="mt-10">
      <h2 className="text-lg font-semibold text-selva-900">{titulo}</h2>
      <ul className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {items.slice(0, 8).map((i) => (
          <li key={i.slug} className="shrink-0 snap-start">
            <Link href={`/negocios/${i.slug}`} className="block rounded-2xl border border-selva-900/10 bg-white px-4 py-3 transition hover:-translate-y-0.5 hover:border-naranja-400 hover:shadow-tarjeta">
              <span className="block max-w-[14rem] truncate font-semibold text-selva-900">{i.nombre}</span>
              <span className="text-xs text-pizarra">{i.categoria} · {i.municipio}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
