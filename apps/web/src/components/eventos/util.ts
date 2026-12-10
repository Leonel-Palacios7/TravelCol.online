import type { EventPublic } from '@/lib/types';

type Idioma = 'es' | 'en';
const f = (o: Intl.DateTimeFormatOptions, idioma: Idioma = 'es') => new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { timeZone: 'America/Bogota', ...o });
export const diaEvento = (iso: string) => f({ day: 'numeric' }).format(new Date(iso));
export const mesEvento = (iso: string, idioma: Idioma = 'es') => f({ month: 'short' }, idioma).format(new Date(iso)).replace('.', '');
export const horaEvento = (iso: string, idioma: Idioma = 'es') => f({ hour: 'numeric', minute: '2-digit' }, idioma).format(new Date(iso));
export const fechaLargaEvento = (iso: string, idioma: Idioma = 'es') => f({ weekday: 'long', day: 'numeric', month: 'long' }, idioma).format(new Date(iso));

/** "sábado 13 de diciembre · 6:00 p. m. – 11:00 p. m." o con dos fechas si termina otro día. */
export function cuandoEvento(e: Pick<EventPublic, 'startsAt' | 'endsAt'>, idioma: Idioma = 'es') {
  const ini = `${fechaLargaEvento(e.startsAt, idioma)} · ${horaEvento(e.startsAt, idioma)}`;
  if (!e.endsAt) return ini;
  const mismoDia = f({ dateStyle: 'short' }).format(new Date(e.startsAt)) === f({ dateStyle: 'short' }).format(new Date(e.endsAt));
  if (mismoDia) return `${ini} – ${horaEvento(e.endsAt, idioma)}`;
  return `${ini} ${idioma === 'en' ? 'to' : 'al'} ${fechaLargaEvento(e.endsAt, idioma)} · ${horaEvento(e.endsAt, idioma)}`;
}

/** Enlace para ver el lugar en Google Maps (sin llave): por coordenadas o por nombre + municipio. */
export function enlaceLugar(e: Pick<EventPublic, 'lat' | 'lng' | 'venue' | 'address' | 'destination'>) {
  const q = e.lat !== null && e.lng !== null ? `${e.lat},${e.lng}` : `${e.venue}, ${e.address ? `${e.address}, ` : ''}${e.destination.name}, Cundinamarca, Colombia`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Agregar a Google Calendar (fechas en UTC con formato básico). */
export function enlaceCalendario(e: Pick<EventPublic, 'title' | 'startsAt' | 'endsAt' | 'venue' | 'destination' | 'slug'>, sitio: string) {
  const b = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fin = e.endsAt ?? new Date(new Date(e.startsAt).getTime() + 2 * 3_600_000).toISOString();
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${b(e.startsAt)}/${b(fin)}`, location: `${e.venue}, ${e.destination.name}`, details: `${sitio}/eventos/${e.slug}` });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
