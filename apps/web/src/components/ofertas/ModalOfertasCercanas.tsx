'use client';

import { useEffect, useRef, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import Link from 'next/link';
import { BadgePercent, Heart, X } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import type { OffersResponse } from '@/lib/types';
import { Foto } from '@/components/ui/Foto';

export interface Municipio { slug: string; name: string }

interface Sugerencia { key: string; href: string; titulo: string; detalle: string; percent: number; precio: number; antes: number; foto: string | null }

const MAX = 4;

function sugerencias(o: OffersResponse, excluir?: string): Sugerencia[] {
  const exp = o.experiences
    .filter((s) => s.promo && s.slug !== excluir)
    .map((s): Sugerencia => ({
      key: `e-${s.id}`, href: `/experiencias/${s.slug}`, titulo: s.title, detalle: `Experiencia · ${s.destination.name}`,
      percent: s.promo!.percent, precio: s.priceCop, antes: s.promo!.listPriceCop, foto: s.cover?.url ?? null,
    }));
  const hosp = o.lodging
    .filter((l) => l.business.slug !== excluir)
    .map((l): Sugerencia => ({
      key: `h-${l.business.id}`, href: `/negocios/${l.business.slug}#hospedaje`, titulo: l.business.name, detalle: `${l.room.name} · ${l.business.destination.name}`,
      percent: l.promo.percent, precio: l.promo.priceFromCop, antes: l.promo.listPriceCop, foto: l.cover?.url ?? null,
    }));
  return [...exp, ...hosp].sort((a, b) => b.percent - a.percent).slice(0, MAX);
}

/**
 * Ventana que aparece al guardar un favorito: descuentos vigentes del mismo municipio (y, si no hay,
 * de toda la región). Se cierra con Esc, con la X o tocando fuera. No aparece si no hay ofertas.
 */
export function ModalOfertasCercanas({ municipio, excluir, abierto, onClose }: { municipio: Municipio; excluir?: string; abierto: boolean; onClose: () => void }) {
  const tr = useTr();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Sugerencia[] | null>(null);
  const [region, setRegion] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    let vivo = true;
    api<OffersResponse>(`/offers?destination=${encodeURIComponent(municipio.slug)}`)
      .then(async (o) => {
        let lista = sugerencias(o, excluir);
        let enRegion = false;
        if (!lista.length) {
          lista = sugerencias(await api<OffersResponse>('/offers'), excluir);
          enRegion = true;
        }
        if (!vivo) return;
        setRegion(enRegion);
        setItems(lista);
        if (!lista.length) onClose();
      })
      .catch(() => { if (vivo) onClose(); });
    return () => { vivo = false; };
  }, [abierto, municipio.slug, excluir, onClose]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && items?.length && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto, items]);

  return (
    <dialog
      ref={dialogo}
      onClose={() => { setItems(null); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}
      className="m-auto w-[min(94vw,560px)] max-w-none rounded-3xl bg-white p-0 text-selva-900 shadow-2xl backdrop:bg-selva-950/60 open:animate-[subir_0.35s_ease-out]"
      aria-labelledby="ofertas-cercanas-titulo"
      data-testid="modal-ofertas"
    >
      {items && items.length > 0 && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral-600"><Heart className="h-4 w-4 fill-coral-500 text-coral-500" aria-hidden />{tr("Guardado en favoritos", "Saved to favorites")}</p>
              <h2 id="ofertas-cercanas-titulo" className="mt-1 text-xl font-bold">
                {region ? 'Descuentos cerca de ti en la región' : `Descuentos en ${municipio.name}`}
              </h2>
              {region && <p className="mt-1 text-sm text-pizarra">{tr("Hoy no hay descuentos en", "No discounts today in")} {municipio.name}; estos están en los municipios vecinos.</p>}
            </div>
            <button type="button" onClick={() => dialogo.current?.close()} className="rounded-full p-2 text-pizarra hover:bg-arena" aria-label={tr("Cerrar", "Close")}><X className="h-5 w-5" /></button>
          </div>
          <ul className="mt-4 space-y-2">
            {items.map((s) => (
              <li key={s.key}>
                <Link href={s.href} onClick={() => dialogo.current?.close()} className="flex items-center gap-3 rounded-2xl p-2 ring-1 ring-selva-900/10 transition hover:bg-naranja-50 hover:ring-naranja-400">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-selva-50">
                    {s.foto && <Foto src={s.foto} alt="" sizes="80px" />}
                    <span className="absolute top-1 left-1 rounded-full bg-coral-600 px-1.5 py-0.5 text-[10px] font-bold text-white">-{s.percent}%</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.titulo}</span>
                    <span className="block truncate text-xs text-pizarra">{s.detalle}</span>
                    <span className="mt-0.5 block text-sm"><span className="font-bold">{formatCOP(s.precio)}</span> <span className="text-xs text-pizarra line-through">{formatCOP(s.antes)}</span></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/ofertas`} onClick={() => dialogo.current?.close()} className="btn-primary mt-5 w-full"><BadgePercent className="h-4 w-4" aria-hidden />{tr("Ver todos los descuentos", "See all discounts")}</Link>
        </div>
      )}
    </dialog>
  );
}
