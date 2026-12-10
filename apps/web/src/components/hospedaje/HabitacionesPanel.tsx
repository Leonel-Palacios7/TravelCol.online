'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { BedDouble, CalendarDays, Image as ImageIcon, Pencil, Plus, Tag } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import type { LodgingRoomOwner } from '@/lib/types';
import { HabitacionForm } from './HabitacionForm';
import { CalendarioHabitacion } from './CalendarioHabitacion';
import { EditorOferta } from '../ofertas/EditorOferta';
import { GestorFotos } from '../negocios/GestorFotos';
import { InsigniaOferta } from '../ofertas/Oferta';

/** Lista de tipos de habitación del dueño con edición y calendario por habitación. */
export function HabitacionesPanel({ businessId, rooms }: { businessId: string; rooms: LodgingRoomOwner[] }) {
  const tr = useTr();
  const router = useRouter();
  const [nueva, setNueva] = useState(rooms.length === 0);
  const [editando, setEditando] = useState<string | null>(null);
  const [calendario, setCalendario] = useState<string | null>(rooms[0]?.id ?? null);
  const [oferta, setOferta] = useState<string | null>(null);
  const [fotos, setFotos] = useState<string | null>(null);
  const [ahora] = useState(() => Date.now());

  return (
    <div className="space-y-4">
      {rooms.map((r) => (
        <div key={r.id} className="card p-5" data-testid="habitacion-duenio">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-selva-900">
                <BedDouble className="h-5 w-5 text-naranja-600" aria-hidden />{r.name}
                {!r.isActive && <span className="rounded-full bg-arena px-2 py-0.5 text-xs text-pizarra">{tr("Oculta", "Hidden")}</span>}
                {r.promoPercent && r.promoEndsAt && new Date(r.promoEndsAt).getTime() > ahora && <InsigniaOferta percent={r.promoPercent} />}
              </h3>
              <p className="text-sm text-pizarra">{r.beds} {tr("· hasta", "· up to")} {r.maxGuests} {tr("huéspedes ·", "guests ·")} {r.units} {r.units === 1 ? 'habitación' : 'habitaciones'} · {formatCOP(r.basePriceCop)} {tr("por noche", "per night")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setCalendario(calendario === r.id ? null : r.id)} aria-expanded={calendario === r.id}>
                <CalendarDays className="h-4 w-4" aria-hidden />{tr("Calendario", "Calendar")}
              </button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setFotos(fotos === r.id ? null : r.id)} aria-expanded={fotos === r.id}>
                <ImageIcon className="h-4 w-4" aria-hidden />{tr("Fotos", "Photos")}
              </button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setOferta(oferta === r.id ? null : r.id)} aria-expanded={oferta === r.id}>
                <Tag className="h-4 w-4" aria-hidden />{tr("Oferta", "Offer")}
              </button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setEditando(editando === r.id ? null : r.id)} aria-expanded={editando === r.id}>
                <Pencil className="h-4 w-4" aria-hidden />{tr("Editar", "Edit")}
              </button>
              <button
                type="button"
                className="btn-ghost px-3.5 py-1.5 text-xs"
                onClick={async () => { await api(`/me/businesses/${businessId}/rooms/${r.id}`, { method: 'PATCH', body: { isActive: !r.isActive } }); router.refresh(); }}
              >
                {r.isActive ? 'Ocultar' : 'Publicar'}
              </button>
            </div>
          </div>
          {editando === r.id && <div className="mt-4 border-t border-selva-900/10 pt-4"><HabitacionForm businessId={businessId} room={r} rooms={rooms} onDone={() => setEditando(null)} /></div>}
          {oferta === r.id && (
            <div className="mt-4">
              <EditorOferta
                endpoint={`/me/businesses/${businessId}/rooms/${r.id}/promo`}
                precioCop={r.basePriceCop}
                unidad="por noche (precio base)"
                actual={r.promoPercent && r.promoEndsAt ? { percent: r.promoPercent, endsAt: r.promoEndsAt } : null}
              />
            </div>
          )}
          {fotos === r.id && (
            <div className="mt-4">
              <GestorFotos base={`/me/businesses/${businessId}/rooms/${r.id}/media`} max={8} titulo={`Fotos de ${r.name}`} ayuda="Cama, baño, vista y balcón: que el huésped vea exactamente lo que reserva." />
            </div>
          )}
          {calendario === r.id && <div className="mt-4"><CalendarioHabitacion businessId={businessId} roomId={r.id} /></div>}
        </div>
      ))}
      {nueva ? (
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-selva-900">{tr("Nueva habitación", "New room")}</h3>
          <HabitacionForm businessId={businessId} rooms={rooms} onDone={() => setNueva(false)} />
        </div>
      ) : (
        <button type="button" className="btn-primary" onClick={() => setNueva(true)}><Plus className="h-4 w-4" aria-hidden />{tr("Agregar tipo de habitación", "Add room type")}</button>
      )}
    </div>
  );
}
