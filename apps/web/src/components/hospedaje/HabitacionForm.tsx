'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AMENITY_LABELS, LODGING_AMENITIES } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import type { LodgingRoomOwner } from '@/lib/types';
import { FormAlert } from '@/components/forms/Field';

/** Crear o editar un tipo de habitación. */
export function HabitacionForm({ businessId, room, onDone }: { businessId: string; room?: LodgingRoomOwner; onDone?: () => void }) {
  const router = useRouter();
  const [v, setV] = useState({
    name: room?.name ?? '',
    description: room?.description ?? '',
    maxGuests: String(room?.maxGuests ?? 2),
    beds: room?.beds ?? '',
    units: String(room?.units ?? 1),
    basePriceCop: String(room?.basePriceCop ?? ''),
    amenities: new Set<string>(room?.amenities ?? []),
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  const id = (k: string) => `${room?.id ?? 'nueva'}-${k}`;
  const err = (k: string) => fieldErrors[k] && <p className="field-error">{fieldErrors[k]}</p>;

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      aria-label={room ? `Editar ${room.name}` : 'Nueva habitación'}
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setFieldErrors({});
        setBusy(true);
        const body = {
          name: v.name, description: v.description, beds: v.beds,
          maxGuests: Number(v.maxGuests), units: Number(v.units), basePriceCop: Number(v.basePriceCop.replace(/\D/g, '')),
          amenities: [...v.amenities],
        };
        try {
          if (room) await api(`/me/businesses/${businessId}/rooms/${room.id}`, { method: 'PATCH', body });
          else await api(`/me/businesses/${businessId}/rooms`, { body });
          router.refresh();
          onDone?.();
        } catch (ex) {
          if (ex instanceof ClientApiError) {
            setError(ex.message);
            setFieldErrors(Object.fromEntries(ex.fieldErrors.map((f) => [f.path, f.message])));
          } else setError('No pudimos guardar la habitación');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor={id('name')} className="label">Nombre</label>
        <input id={id('name')} className="input" value={v.name} onChange={set('name')} placeholder="Doble estándar" required />
        {err('name')}
      </div>
      <div>
        <label htmlFor={id('beds')} className="label">Camas</label>
        <input id={id('beds')} className="input" value={v.beds} onChange={set('beds')} placeholder="1 cama doble y 1 sencilla" required />
        {err('beds')}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={id('description')} className="label">Descripción</label>
        <textarea id={id('description')} className="input min-h-20" value={v.description} onChange={set('description')} placeholder="Vista, ventilación, baño, lo que la hace especial (mínimo 20 caracteres)" required />
        {err('description')}
      </div>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <div>
          <label htmlFor={id('maxGuests')} className="label">Huéspedes máx.</label>
          <input id={id('maxGuests')} type="number" min={1} max={30} className="input" value={v.maxGuests} onChange={set('maxGuests')} required />
        </div>
        <div>
          <label htmlFor={id('units')} className="label">Cuántas hay</label>
          <input id={id('units')} type="number" min={1} max={200} className="input" value={v.units} onChange={set('units')} required />
        </div>
        <div>
          <label htmlFor={id('price')} className="label">Precio por noche</label>
          <input id={id('price')} inputMode="numeric" className="input" value={v.basePriceCop} onChange={set('basePriceCop')} placeholder="180000" required />
          {err('basePriceCop')}
        </div>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="label">Servicios incluidos</legend>
        <div className="flex flex-wrap gap-2">
          {LODGING_AMENITIES.map((a) => (
            <label key={a} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-arena px-3 py-1 text-sm has-[:checked]:bg-naranja-100 has-[:checked]:text-selva-900">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-naranja-600"
                checked={v.amenities.has(a)}
                onChange={(e) => setV((p) => { const s = new Set(p.amenities); if (e.target.checked) s.add(a); else s.delete(a); return { ...p, amenities: s }; })}
              />
              {AMENITY_LABELS[a]}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{room ? 'Guardar cambios' : 'Agregar habitación'}
        </button>
        {onDone && <button type="button" className="btn-ghost" onClick={onDone}>Cerrar</button>}
      </div>
    </form>
  );
}
