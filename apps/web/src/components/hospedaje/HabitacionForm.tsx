'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AMENITY_LABELS, LODGING_AMENITIES } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import type { LodgingRoomOwner } from '@/lib/types';
import { FormAlert } from '@/components/forms/Field';

const OTRA = '__otra__';

const NOMBRES = [
  'Sencilla', 'Doble estándar', 'Doble superior', 'Doble con vista', 'Twin (2 camas sencillas)', 'Triple', 'Cuádruple',
  'Familiar', 'Suite', 'Suite con jacuzzi', 'Cabaña', 'Cabaña familiar', 'Glamping', 'Habitación compartida (hostal)', 'Apartamento',
];
const CAMAS = [
  '1 cama sencilla', '1 cama doble', '1 cama queen', '1 cama king', '2 camas sencillas', '2 camas dobles',
  '1 cama doble y 1 sencilla', '1 cama queen y 1 sencilla', '1 cama doble y 2 sencillas', '2 camas dobles y 1 sencilla',
  '3 camas sencillas', '1 camarote y 1 cama doble', '4 camarotes',
];
const PRECIOS = [60_000, 80_000, 100_000, 120_000, 150_000, 180_000, 200_000, 250_000, 300_000, 350_000, 400_000, 500_000, 600_000];
const pesos = (n: number) => `$${n.toLocaleString('es-CO')}`;

/** Descripciones sugeridas: se cargan en el campo y el dueño las ajusta. */
const DESCRIPCIONES = [
  'Habitación cómoda y ventilada, con baño privado y agua caliente. Ideal para descansar después de recorrer el pueblo.',
  'Habitación con aire acondicionado, televisor y Wi-Fi, a pocos pasos de la piscina y las zonas verdes.',
  'Amplia y luminosa, con balcón y vista a las montañas. Incluye desayuno típico preparado en casa.',
  'Perfecta para familias: espacio para todos, baño privado y acceso a piscina, kiosco y parqueadero.',
  'Cabaña rodeada de naturaleza, con terraza, hamaca y sonido del río. Ideal para desconectarse.',
  'Suite con cama king, jacuzzi y vista panorámica. Pensada para escapadas en pareja y ocasiones especiales.',
];

/**
 * Lista desplegable con opciones listas y «Otra…» para escribir un valor propio.
 * Si el valor guardado no está en la lista, se muestra directamente como «Otra».
 */
function ElegirOEscribir({
  id, value, onChange, opciones, placeholder, inputMode,
}: {
  id: string; value: string; onChange: (v: string) => void; opciones: Array<{ value: string; label: string }>; placeholder: string; inputMode?: 'numeric' | 'text';
}) {
  const enLista = opciones.some((o) => o.value === value);
  const [otra, setOtra] = useState(value !== '' && !enLista);
  return (
    <div className="grid gap-2">
      <select
        id={id}
        className="input"
        value={otra ? OTRA : value}
        onChange={(e) => {
          if (e.target.value === OTRA) { setOtra(true); onChange(''); }
          else { setOtra(false); onChange(e.target.value); }
        }}
        required={!otra}
      >
        <option value="" disabled>Elige una opción…</option>
        {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        <option value={OTRA}>Otra… (escribir)</option>
      </select>
      {otra && (
        <input
          className="input"
          aria-label={`${placeholder} (escribe tu opción)`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          autoFocus
          required
        />
      )}
    </div>
  );
}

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
  const put = (k: keyof typeof v) => (x: string) => setV((p) => ({ ...p, [k]: x }));
  const numeros = (desde: number, hasta: number, nombre: (n: number) => string) =>
    Array.from({ length: hasta - desde + 1 }, (_, i) => ({ value: String(desde + i), label: nombre(desde + i) }));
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
        <ElegirOEscribir id={id('name')} value={v.name} onChange={put('name')} opciones={NOMBRES.map((n) => ({ value: n, label: n }))} placeholder="Ej. Habitación del jardín" />
        {err('name')}
      </div>
      <div>
        <label htmlFor={id('beds')} className="label">Camas</label>
        <ElegirOEscribir id={id('beds')} value={v.beds} onChange={put('beds')} opciones={CAMAS.map((n) => ({ value: n, label: n }))} placeholder="Ej. 1 cama doble y 1 sofá cama" />
        {err('beds')}
      </div>
      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor={id('description')} className="label">Descripción</label>
          <select
            className="input mb-1 w-auto max-w-full py-1.5 text-sm"
            aria-label="Usar una descripción sugerida"
            value=""
            onChange={(e) => { const d = DESCRIPCIONES[Number(e.target.value)]; if (d) setV((p) => ({ ...p, description: d })); }}
          >
            <option value="" disabled>Usar una descripción sugerida…</option>
            {DESCRIPCIONES.map((d, i) => <option key={i} value={i}>{d.length > 70 ? `${d.slice(0, 70)}…` : d}</option>)}
          </select>
        </div>
        <textarea id={id('description')} className="input min-h-20" value={v.description} onChange={set('description')} placeholder="Vista, ventilación, baño, lo que la hace especial (mínimo 20 caracteres)" required />
        {err('description')}
      </div>
      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
        <div>
          <label htmlFor={id('maxGuests')} className="label">Huéspedes máx.</label>
          <ElegirOEscribir id={id('maxGuests')} value={v.maxGuests} onChange={put('maxGuests')} opciones={numeros(1, 12, (n) => `${n} ${n === 1 ? 'huésped' : 'huéspedes'}`)} placeholder="Máximo 30" inputMode="numeric" />
        </div>
        <div>
          <label htmlFor={id('units')} className="label">Cuántas hay</label>
          <ElegirOEscribir id={id('units')} value={v.units} onChange={put('units')} opciones={numeros(1, 20, (n) => `${n} ${n === 1 ? 'habitación' : 'habitaciones'}`)} placeholder="Máximo 200" inputMode="numeric" />
        </div>
        <div>
          <label htmlFor={id('price')} className="label">Precio por noche</label>
          <ElegirOEscribir id={id('price')} value={v.basePriceCop} onChange={put('basePriceCop')} opciones={PRECIOS.map((n) => ({ value: String(n), label: pesos(n) }))} placeholder="Ej. 165000" inputMode="numeric" />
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
