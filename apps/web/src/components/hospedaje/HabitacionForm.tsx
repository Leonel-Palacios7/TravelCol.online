'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AMENITY_LABELS, LODGING_AMENITIES } from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import type { LodgingRoomOwner } from '@/lib/types';
import { FormAlert } from '@/components/forms/Field';
import { CAMAS, cop, DESCRIPCIONES, HUESPEDES, PRECIOS, TIPOS_HABITACION, UNIDADES } from './opciones-habitacion';

const OTRO = '__otro__';

/**
 * Lista desplegable con las opciones habituales y "Otro…" para escribir un valor propio. Si el valor
 * guardado no está en la lista (habitación editada), arranca directamente en modo "Otro".
 */
type Opcion = { value: string; label: string };

function SelectConOtro({ id, label, value, onChange, opciones, propias = [], placeholder, otroLabel, inputMode, error }: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  opciones: Opcion[]; propias?: Opcion[]; placeholder: string; otroLabel?: string;
  inputMode?: 'numeric' | 'text'; error?: React.ReactNode;
}) {
  const tr = useTr();
  otroLabel ??= tr("Otro… (escribir)", "Other… (type it)");
  // Primero lo que el hotel ya usa en sus habitaciones; luego las opciones comunes sin repetir.
  const comunes = opciones.filter((o) => !propias.some((p) => p.value === o.value));
  const [otro, setOtro] = useState(() => value !== '' && ![...propias, ...comunes].some((o) => o.value === value));
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select
        id={id}
        className="input"
        value={otro ? OTRO : value}
        onChange={(e) => {
          if (e.target.value === OTRO) { setOtro(true); onChange(''); }
          else { setOtro(false); onChange(e.target.value); }
        }}
        required={!otro}
      >
        <option value="" disabled>{placeholder}</option>
        {propias.length > 0 ? (
          <>
            <optgroup label={tr("Usadas en tu hotel", "Used at your hotel")}>
              {propias.map((o) => <option key={`p-${o.value}`} value={o.value}>{o.label}</option>)}
            </optgroup>
            <optgroup label={tr("Opciones comunes", "Common options")}>
              {comunes.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </optgroup>
          </>
        ) : (
          comunes.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)
        )}
        <option value={OTRO}>{otroLabel}</option>
      </select>
      {otro && (
        <input
          aria-label={`${label} (otro valor)`}
          className="input mt-2"
          value={value}
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
          placeholder={tr("Escribe el valor", "Type the value")}
          autoFocus
          required
        />
      )}
      {error}
    </div>
  );
}

/** Crear o editar un tipo de habitación. */
/** Valores distintos que el hotel ya usa en sus habitaciones (para ofrecerlos primero en cada lista). */
function usados<T extends string | number>(rooms: LodgingRoomOwner[], campo: (r: LodgingRoomOwner) => T, etiqueta: (v: T) => string): Opcion[] {
  const vistos = new Set<string>();
  const out: Opcion[] = [];
  for (const r of rooms) {
    const v = campo(r);
    const k = String(v);
    if (k && !vistos.has(k)) { vistos.add(k); out.push({ value: k, label: etiqueta(v) }); }
  }
  return out;
}

export function HabitacionForm({ businessId, room, onDone, rooms = [] }: { businessId: string; room?: LodgingRoomOwner; onDone?: () => void; rooms?: LodgingRoomOwner[] }) {
  const tr = useTr();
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
  const val = (k: keyof typeof v) => (x: string) => setV((p) => ({ ...p, [k]: x }));
  // Al escoger un tipo conocido se sugieren camas y huéspedes (se pueden cambiar después).
  const elegirTipo = (nombre: string) => {
    const t = TIPOS_HABITACION.find((x) => x.nombre === nombre);
    setV((p) => (t && !room ? { ...p, name: nombre, beds: t.camas, maxGuests: String(t.huespedes) } : { ...p, name: nombre }));
    setSugerido((n) => n + 1);
  };
  const [sugerido, setSugerido] = useState(0);
  const otras = rooms.filter((r) => r.id !== room?.id);
  const propias = {
    nombre: usados(otras, (r) => r.name, (v) => v),
    camas: usados(otras, (r) => r.beds, (v) => v),
    huespedes: usados(otras, (r) => r.maxGuests, (n) => (n === 1 ? '1 huésped' : `${n} huéspedes`)),
    unidades: usados(otras, (r) => r.units, (n) => (n === 1 ? '1 habitación' : `${n} habitaciones`)),
    precios: usados(otras, (r) => r.basePriceCop, (n) => cop(n)),
    descripciones: usados(otras, (r) => r.description, (v) => v),
  };
  // Servicios que el hotel ya ofrece en otras habitaciones: se muestran primero.
  const serviciosHotel = new Set(otras.flatMap((r) => r.amenities));
  const servicios = [...LODGING_AMENITIES].sort((a, b) => Number(serviciosHotel.has(b)) - Number(serviciosHotel.has(a)));
  /** Copia camas, huéspedes, cantidad, precio, descripción y servicios de otra habitación del hotel. */
  const partirDe = (roomId: string) => {
    const r = otras.find((x) => x.id === roomId);
    if (!r) return;
    setV((p) => ({ ...p, description: r.description, maxGuests: String(r.maxGuests), beds: r.beds, units: String(r.units), basePriceCop: String(r.basePriceCop), amenities: new Set(r.amenities) }));
    setSugerido((n) => n + 1);
  };
  const id = (k: string) => `${room?.id ?? 'nueva'}-${k}`;
  const err = (k: string) => fieldErrors[k] && <p className="field-error">{fieldErrors[k]}</p>;

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      aria-label={room ? `Editar ${room.name}` : tr("Nueva habitación", "New room")}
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
      {!room && otras.length > 0 && (
        <div className="sm:col-span-2">
          <label htmlFor={id('copiar')} className="label">{tr("Partir de una habitación de tu hotel", "Start from one of your hotel’s rooms")}</label>
          <select id={id('copiar')} className="input" value="" data-testid="partir-de" onChange={(e) => partirDe(e.target.value)}>
            <option value="" disabled>{tr("Copiar camas, precio y servicios de…", "Copy beds, price and amenities from…")}</option>
            {otras.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.beds} · {cop(r.basePriceCop)}</option>)}
          </select>
        </div>
      )}
      <SelectConOtro
        id={id('name')} label={tr("Tipo de habitación", "Room type")} value={v.name} onChange={elegirTipo} placeholder={tr("Escoge el tipo", "Choose the type")}
        opciones={TIPOS_HABITACION.map((t) => ({ value: t.nombre, label: t.nombre }))} propias={propias.nombre} error={err('name')}
      />
      <SelectConOtro
        key={`camas-${sugerido}`}
        id={id('beds')} label={tr("Camas", "Beds")} value={v.beds} onChange={val('beds')} placeholder={tr("Escoge las camas", "Choose the beds")}
        opciones={CAMAS.map((c) => ({ value: c, label: c }))} propias={propias.camas} error={err('beds')}
      />
      <div className="sm:col-span-2">
        <label htmlFor={id('description')} className="label">{tr("Descripción", "Description")}</label>
        <select
          aria-label={tr("Usar una descripción sugerida", "Use a suggested description")}
          className="input mb-2"
          value=""
          onChange={(e) => { if (e.target.value) setV((p) => ({ ...p, description: e.target.value })); }}
        >
          <option value="">{tr("Escoge una descripción sugerida (luego la puedes editar)", "Choose a suggested description (you can edit it later)")}</option>
          {propias.descripciones.length > 0 && (
            <optgroup label={tr("Usadas en tu hotel", "Used at your hotel")}>
              {propias.descripciones.map((d) => <option key={`p-${d.value}`} value={d.value}>{d.label.length > 90 ? `${d.label.slice(0, 90)}…` : d.label}</option>)}
            </optgroup>
          )}
          <optgroup label={tr("Sugeridas", "Suggested")}>
            {DESCRIPCIONES.map((d) => <option key={d} value={d}>{d.length > 90 ? `${d.slice(0, 90)}…` : d}</option>)}
          </optgroup>
        </select>
        <textarea id={id('description')} className="input min-h-20" value={v.description} onChange={set('description')} placeholder={tr("Vista, ventilación, baño, lo que la hace especial (mínimo 20 caracteres)", "View, ventilation, bathroom, what makes it special (at least 20 characters)")} required />
        {err('description')}
      </div>
      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
        <SelectConOtro
          key={`huespedes-${sugerido}`}
          id={id('maxGuests')} label={tr("Huéspedes máx.", "Max. guests")} value={v.maxGuests} onChange={val('maxGuests')} placeholder={tr("Escoge", "Choose")} inputMode="numeric"
          opciones={HUESPEDES.map((n) => ({ value: String(n), label: n === 1 ? '1 huésped' : `${n} huéspedes` }))} otroLabel="Otro número…" propias={propias.huespedes}
        />
        <SelectConOtro
          key={`unidades-${sugerido}`}
          id={id('units')} label={tr("Cuántas hay", "How many there are")} value={v.units} onChange={val('units')} placeholder={tr("Escoge", "Choose")} inputMode="numeric"
          opciones={UNIDADES.map((n) => ({ value: String(n), label: n === 1 ? '1 habitación' : `${n} habitaciones` }))} otroLabel="Otro número…" propias={propias.unidades}
        />
        <SelectConOtro
          key={`precio-${sugerido}`}
          id={id('price')} label={tr("Precio por noche", "Price per night")} value={v.basePriceCop} onChange={val('basePriceCop')} placeholder={tr("Escoge el precio", "Choose the price")} inputMode="numeric"
          opciones={PRECIOS.map((n) => ({ value: String(n), label: cop(n) }))} otroLabel="Otro valor…" propias={propias.precios} error={err('basePriceCop')}
        />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="label">{tr("Servicios incluidos", "Included amenities")}{serviciosHotel.size > 0 && <span className="font-normal text-pizarra"> {tr("· primero los que ya ofrece tu hotel", "· your hotel’s existing amenities first")}</span>}</legend>
        <div className="flex flex-wrap gap-2">
          {servicios.map((a) => (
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
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{room ? 'Guardar cambios' : tr("Agregar habitación", "Add room")}
        </button>
        {onDone && <button type="button" className="btn-ghost" onClick={onDone}>{tr("Cerrar", "Close")}</button>}
      </div>
    </form>
  );
}
