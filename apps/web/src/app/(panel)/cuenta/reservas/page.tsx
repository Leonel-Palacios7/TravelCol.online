import Link from 'next/link';
import type { BookingDto } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookingRow } from '@/components/account/BookingRow';

export default async function ReservasPage() {
  const tr = await getTr();
  const bookings = await apiGet<BookingDto[]>('/bookings/me');
  return (
    <>
      <PanelTitle title={tr("Mis reservas", "My bookings")}>{tr("Consulta el estado, paga reservas pendientes, cancela según la política o deja tu reseña.", "Check the status, pay pending bookings, cancel under the policy or leave your review.")}</PanelTitle>
      {bookings.length ? (
        <div className="space-y-3">{bookings.map((b) => <BookingRow key={b.id} b={b} />)}</div>
      ) : (
        <EmptyState title={tr("Todavía no has hecho reservas", "You haven’t made any bookings yet")} action={<Link href="/experiencias" className="btn-miel">{tr("Explorar experiencias", "Explore experiences")}</Link>} />
      )}
    </>
  );
}
