'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Heart, Loader2, Tag, X } from 'lucide-react';
import type { ServiceCardDto } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import { FOTO_CATEGORIA } from '@/lib/fotos';
import { Foto } from '@/components/ui/Foto';

const MAX = 3;

/**
 * Ventana que aparece al guardar un favorito: descuentos vigentes del mismo municipio y, si no
 * hay, los de la región. Se cierra con Esc, con la X o tocando fuera.
 */
export function SugerenciasDescuento({ municipio, excluirId, onClose }: { municipio: { slug: string; name: string }; excluirId?: string; onClose: () => void }) {
  const t = useT();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<ServiceCardDto[] | null>(null);
  const [cercanos, setCercanos] = useState(false);

  useEffect(() => {
    dialogo.current?.showModal();
    let vivo = true;
    (async () => {
      const limpiar = (xs: ServiceCardDto[]) => xs.filter((x) => x.id !== excluirId).slice(0, MAX);
      try {
        const aqui = limpiar(await api<ServiceCardDto[]>(`/services/deals?destination=${encodeURIComponent(municipio.slug)}`));
        if (aqui.length) { if (vivo) setItems(aqui); return; }
        const region = limpiar(await api<ServiceCardDto[]>('/services/deals'));
        if (vivo) { setCercanos(true); setItems(region); }
      } catch {
        if (vivo) setItems([]);
      }
    })();
    return () => { vivo = false; };
  }, [municipio.slug, excluirId]);

  return createPortal(
    <dialog
      ref={dialogo}
      onClose={onClose}
      onClick={(e) => { e.stopPropagation(); if (e.target === dialogo.current) dialogo.current?.close(); }}
      aria-labelledby="sugerencias-titulo"
      className="m-auto w-[min(92vw,28rem)] overflow-hidden rounded-3xl bg-white p-0 text-selva-900 shadow-suave backdrop:bg-selva-950/50 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral-600"><Heart className="h-4 w-4 fill-coral-600" aria-hidden />{t('Guardado en favoritos')}</p>
            <h2 id="sugerencias-titulo" className="mt-1 text-xl font-bold">
              {cercanos ? 'Descuentos en la región' : `Descuentos en ${municipio.name}`}
            </h2>
            {cercanos && <p className="mt-1 text-sm text-pizarra">{t('Por ahora no hay descuentos en')} {municipio.name}; estos están cerca.</p>}
          </div>
          <button type="button" onClick={() => dialogo.current?.close()} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-crema" aria-label={t('Cerrar')}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {items === null ? (
          <p className="flex items-center gap-2 py-8 text-sm text-pizarra"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Buscando descuentos…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-sm text-pizarra">{t('No hay descuentos vigentes en este momento. Te avisaremos cuando aparezcan.')}</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {items.map((s) => {
              const respaldo = FOTO_CATEGORIA[s.category.slug];
              const usarRespaldo = !s.cover || (s.cover.url.endsWith('.svg') && !!respaldo);
              return (
                <li key={s.id}>
                  <Link href={`/experiencias/${s.slug}`} className="group flex items-center gap-3 rounded-2xl p-2 ring-1 ring-selva-900/5 transition hover:bg-crema hover:ring-naranja-300" onClick={() => dialogo.current?.close()}>
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-selva-50">
                      <Foto foto={usarRespaldo ? respaldo : undefined} src={usarRespaldo ? undefined : s.cover?.url} alt="" sizes="80px" />
                      {s.discountPercent != null && (
                        <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 rounded-full bg-naranja-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm"><Tag className="h-2.5 w-2.5" aria-hidden />−{s.discountPercent} %</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold group-hover:text-naranja-700">{s.title}</p>
                      <p className="text-xs text-pizarra">{s.destination.name}</p>
                      <p className="mt-0.5 text-sm">
                        <span className="font-bold text-naranja-700">{formatCOP(s.priceCop)}</span>
                        {s.listPriceCop && <span className="ml-1.5 text-xs text-pizarra line-through">{formatCOP(s.listPriceCop)}</span>}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => dialogo.current?.close()}>Seguir explorando</button>
          <Link href="/descuentos" className="btn-primary" onClick={() => dialogo.current?.close()}>{t('Ver todos los descuentos')}</Link>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
