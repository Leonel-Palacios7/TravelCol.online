'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { History, X } from 'lucide-react';
import { Foto } from '@/components/ui/Foto';
import { fotoNegocio } from '@/lib/fotos';

/**
 * "Vistos recientemente": solo en este navegador (localStorage), sin datos personales.
 * Guarda lo mínimo para pintar la tarjeta; si el negocio cambia, la ficha se actualiza en la siguiente visita.
 */
export interface Visto { slug: string; nombre: string; categoria: string; categoriaSlug: string; municipio: string }

const CLAVE = 'tc:vistos';
const MAX = 8;
const oyentes = new Set<() => void>();
let cache: { raw: string | null; lista: Visto[] } = { raw: null, lista: [] };

function esVisto(v: unknown): v is Visto {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return ['slug', 'nombre', 'categoria', 'categoriaSlug', 'municipio'].every((k) => typeof o[k] === 'string' && (o[k] as string).length <= 200);
}

function leer(): Visto[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(CLAVE); } catch { return cache.lista; }
  if (raw === cache.raw) return cache.lista;
  let lista: Visto[] = [];
  try {
    const datos: unknown = raw ? JSON.parse(raw) : [];
    lista = Array.isArray(datos) ? datos.filter(esVisto).filter((v, i, todos) => todos.findIndex((o) => o.slug === v.slug) === i).slice(0, MAX) : [];
  } catch { lista = []; }
  cache = { raw, lista };
  return lista;
}

function escribir(lista: Visto[]) {
  try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch { /* modo privado o cuota llena */ }
  oyentes.forEach((o) => o());
}

function suscribir(cb: () => void) {
  oyentes.add(cb);
  const alCambiar = (e: StorageEvent) => { if (e.key === CLAVE) cb(); };
  window.addEventListener('storage', alCambiar);
  return () => { oyentes.delete(cb); window.removeEventListener('storage', alCambiar); };
}

const vacio: Visto[] = [];
const useVistos = () => useSyncExternalStore(suscribir, leer, () => vacio);

/** Se monta en la ficha del negocio: lo pone de primero en la lista. */
export function RegistrarVisto(props: Visto) {
  const { slug, nombre, categoria, categoriaSlug, municipio } = props;
  useEffect(() => {
    escribir([{ slug, nombre, categoria, categoriaSlug, municipio }, ...leer().filter((v) => v.slug !== slug)].slice(0, MAX));
  }, [slug, nombre, categoria, categoriaSlug, municipio]);
  return null;
}

/** Carrusel horizontal con lo visto; no se muestra si no hay nada (o solo el negocio actual). */
export function VistosRecientes({ excluir, className }: { excluir?: string; className?: string }) {
  const lista = useVistos().filter((v) => v.slug !== excluir);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="vistos-titulo" className={className}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="vistos-titulo" className="flex items-center gap-2 text-lg font-semibold text-selva-900">
          <History className="h-5 w-5 text-naranja-600" aria-hidden />Vistos recientemente
        </h2>
        <button type="button" onClick={() => escribir([])} className="inline-flex items-center gap-1 text-sm text-pizarra hover:text-naranja-700">
          <X className="h-4 w-4" aria-hidden />Borrar historial
        </button>
      </div>
      <ul className="-mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pt-1.5 pb-3 sm:mx-0 sm:px-0">
        {lista.map((v) => (
          <li key={v.slug} className="w-52 shrink-0 snap-start">
            <Link href={`/negocios/${v.slug}`} className="group block overflow-hidden rounded-2xl border border-selva-900/10 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Foto foto={fotoNegocio(v.categoriaSlug, v.slug)} sizes="208px" className="transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-3">
                <p className="truncate font-semibold text-selva-900">{v.nombre}</p>
                <p className="truncate text-xs text-pizarra">{v.categoria} · {v.municipio}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
