import { apiGetOrNull } from '@/lib/api-server';
import { AceptarLegal, type DocPendiente } from './AceptarLegal';

/**
 * Si se publicó una versión nueva de los Términos o de la Política de datos y el usuario no la ha
 * aceptado, se le pide aceptarla (queda constancia con fecha, versión e IP cifrada).
 */
export async function AvisoLegal() {
  const r = await apiGetOrNull<{ pending: DocPendiente[] }>('/users/me/legal').catch(() => null);
  if (!r || r.pending.length === 0) return null;
  return <AceptarLegal docs={r.pending} />;
}
