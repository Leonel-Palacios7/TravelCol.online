'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BedDouble, CalendarDays, Pencil, Plus } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCOP } from '@/lib/format';
import type { LodgingRoomOwner } from '@/lib/types';
import { HabitacionForm } from './HabitacionForm';
import { CalendarioHabitacion } from './CalendarioHabitacion';

/** Lista de tipos de habitación del dueño con edición y calendario por habitación. */
export function HabitacionesPanel({ businessId, rooms }: { businessId: string; rooms: LodgingRoomOwner[] }) {
  const t = useT();
  const router = useRouter();
  const [nueva, setNueva] = useState(rooms.length === 0);
  const [editando, setEditando] = useState<string | null>(null);
  const [calendario, setCalendario] = useState<string | null>(rooms[0]?.id ?? null);

  return (
    <div className="space-y-4">
      {rooms.map((r) => (
        <div key={r.id} className="card p-5" data-testid="habitacion-duenio">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-selva-900">
                <BedDouble className="h-5 w-5 text-naranja-600" aria-hidden />{r.name}
                {!r.isActive && <span className="rounded-full bg-arena px-2 py-0.5 text-xs text-pizarra">Oculta</span>}
              </h3>
              <p className="text-sm text-pizarra">{r.beds} · hasta {r.maxGuests} {t('huéspedes ·')} {r.units} {r.units === 1 ? 'habitación' : 'habitaciones'} · {formatCOP(r.basePriceCop)} {t('por noche')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setCalendario(calendario === r.id ? null : r.id)} aria-expanded={calendario === r.id}>
                <CalendarDays className="h-4 w-4" aria-hidden />Calendario
              </button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-xs" onClick={() => setEditando(editando === r.id ? null : r.id)} aria-expanded={editando === r.id}>
                <Pencil className="h-4 w-4" aria-hidden />Editar
              </button>
              <button
                type="button"
                className="btn-ghost px-3.5 py-1.5 text-xs"
                onClick={async () => { await api(`/me/businesses/${businessId}/rooms/${r.id}`, { method: 'PATCH', body: { isActive: !r.isActive } }); router.refresh(); }}
              >
                {r.isActive ? t('Ocultar') : t('Publicar')}
              </button>
            </div>
          </div>
          {editando === r.id && <div className="mt-4 border-t border-selva-900/10 pt-4"><HabitacionForm businessId={businessId} room={r} rooms={rooms} onDone={() => setEditando(null)} /></div>}
          {calendario === r.id && <div className="mt-4"><CalendarioHabitacion businessId={businessId} roomId={r.id} /></div>}
        </div>
      ))}
      {nueva ? (
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-selva-900">{t('Nueva habitación')}</h3>
          <HabitacionForm businessId={businessId} rooms={rooms} onDone={() => setNueva(false)} />
        </div>
      ) : (
        <button type="button" className="btn-primary" onClick={() => setNueva(true)}><Plus className="h-4 w-4" aria-hidden />{t('Agregar tipo de habitación')}</button>
      )}
    </div>
  );
}
