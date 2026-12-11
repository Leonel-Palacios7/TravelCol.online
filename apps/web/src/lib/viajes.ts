import type { TripItemKind } from '@travelcol/contracts';
import { par, type Par } from '@/lib/i18n/idioma';

export interface TripItem { id: string; day: number; position: number; kind: TripItemKind; refSlug: string | null; title: string; time: string | null; note: string | null }
export interface Trip { id: string; title: string; destinationSlug: string | null; startDate: string | null; days: number; notes: string | null; updatedAt: string; items: TripItem[] }
export interface TripRow { id: string; title: string; destinationSlug: string | null; startDate: string | null; days: number; itemCount: number; updatedAt: string }

export const TIPO_PARADA: Record<TripItemKind, Par> = {
  EXPERIENCE: par('Experiencia', 'Experience'),
  BUSINESS: par('Negocio', 'Business'),
  EVENT: par('Evento', 'Event'),
  SITE: par('Sitio turístico', 'Sight'),
  NOTE: par('Nota', 'Note'),
};

/** Enlace a la ficha pública de una parada (si la tiene). */
export function enlaceParada(i: Pick<TripItem, 'kind' | 'refSlug'>) {
  if (!i.refSlug) return null;
  if (i.kind === 'EXPERIENCE') return `/experiencias/${i.refSlug}`;
  if (i.kind === 'BUSINESS') return `/negocios/${i.refSlug}`;
  if (i.kind === 'EVENT') return `/eventos/${i.refSlug}`;
  return null;
}

/** Fecha (AAAA-MM-DD) del día N del viaje, si el plan tiene fecha de inicio. */
export function fechaDelDia(startDate: string | null, day: number) {
  if (!startDate) return null;
  const d = new Date(`${startDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + day - 1);
  return d.toISOString().slice(0, 10);
}

const escaparIcs = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/**
 * Calendario .ics del viaje (Google Calendar, Outlook, Apple). Paradas con hora: evento de 1 hora en
 * hora de Colombia; sin hora: evento de día completo. Requiere fecha de inicio.
 */
export function icsDelViaje(t: Trip, origen: string) {
  if (!t.startDate) return null;
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TravelCol.online//Planificador//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escaparIcs(t.title)}`];
  for (const i of t.items) {
    const dia = fechaDelDia(t.startDate, i.day)!.replace(/-/g, '');
    const enlace = enlaceParada(i);
    lineas.push('BEGIN:VEVENT', `UID:${i.id}@travelcol.online`, `DTSTAMP:${ahora}`);
    if (i.time) {
      const [h, m] = i.time.split(':').map(Number);
      const fin = `${String(Math.min(h! + 1, 23)).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
      lineas.push(`DTSTART;TZID=America/Bogota:${dia}T${i.time.replace(':', '')}00`, `DTEND;TZID=America/Bogota:${dia}T${fin}`);
    } else {
      const sig = fechaDelDia(t.startDate, i.day + 1)!.replace(/-/g, '');
      lineas.push(`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${sig}`);
    }
    lineas.push(`SUMMARY:${escaparIcs(i.title)}`);
    const desc = [i.note, enlace ? `${origen}${enlace}` : null].filter(Boolean).join('\n');
    if (desc) lineas.push(`DESCRIPTION:${escaparIcs(desc)}`);
    lineas.push('END:VEVENT');
  }
  lineas.push('END:VCALENDAR');
  return lineas.join('\r\n');
}
