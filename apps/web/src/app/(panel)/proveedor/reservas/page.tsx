import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDateTime, formatPhone } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import type { ProviderBookingRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import Link from 'next/link';


export default async function ProveedorReservas({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const tr = await getTr();
  const SCOPES = [
    { value: 'upcoming', label: tr("Próximas", "Upcoming") },
    { value: 'past', label: tr("Pasadas", "Past") },
    { value: 'all', label: tr("Todas", "All") },
  ];
  const sp = await searchParams;
  const scope = SCOPES.some((s) => s.value === sp.scope) ? sp.scope! : 'upcoming';
  const rows = await apiGet<ProviderBookingRow[]>(`/providers/me/bookings?scope=${scope}`);
  return (
    <>
      <PanelTitle title={tr("Reservas", "Bookings")}>{tr("Solo verás datos de contacto de reservas confirmadas de tus propias experiencias.", "You’ll only see contact details for confirmed bookings of your own experiences.")}</PanelTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {SCOPES.map((s) => (
          <Link key={s.value} href={`/proveedor/reservas?scope=${s.value}`} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${s.value === scope ? 'bg-naranja-500 text-tinta' : 'bg-white text-selva-900 shadow-tarjeta'}`}>{s.label}</Link>
        ))}
      </div>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((b) => (
            <article key={b.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-selva-900">{b.serviceTitle}</p>
                  <p className="text-sm text-pizarra">{formatDateTime(b.startsAt, tr.idioma)} · <span className="font-mono">{b.code}</span></p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div><p className="text-xs text-pizarra uppercase">{tr("Cliente", "Customer")}</p><p className="font-medium">{b.customerName}</p><p>{formatPhone(b.contactPhone)}</p></div>
                <div><p className="text-xs text-pizarra uppercase">{tr("Participantes (", "Participants (")}{b.participants})</p><p>{b.participantNames.join(', ')}</p>{b.notes && <p className="mt-1 text-pizarra">{tr("Nota:", "Note:")} {b.notes}</p>}</div>
                <div>
                  <p className="text-xs text-pizarra uppercase">{tr("Liquidación", "Payout")}</p>
                  <p>{tr("Venta", "Sale")} {formatCOP(b.subtotalCop)}</p>
                  <p>{tr("Comisión −", "Commission −")}{formatCOP(b.commissionCop)}</p>
                  <p className="font-semibold">{tr("Neto", "Net")} {formatCOP(b.providerNetCop)}</p>
                </div>
              </div>
              {b.status === 'CONFIRMED' && new Date(b.startsAt) > new Date() && (
                <div className="mt-4 border-t border-selva-900/10 pt-4">
                  <ActionDialog
                    label={tr("Cancelar por fuerza mayor", "Cancel due to force majeure")}
                    variant="danger"
                    title={tr("Cancelar la reserva", "Cancel the booking")}
                    description={tr("Al cancelar como operador, el turista recibe reembolso del 100 % y se revierte tu comisión. Úsalo solo si no puedes prestar el servicio.", "When you cancel as the operator, the traveler gets a 100% refund and your commission is reversed. Use it only if you can’t provide the service.")}
                    endpoint={`/providers/me/bookings/${b.id}/cancel`}
                    fields={[{ name: 'reason', label: tr("Motivo (se informa al turista)", "Reason (shared with the traveler)"), type: 'textarea', required: true }]}
                    submitLabel={tr("Cancelar reserva", "Cancel booking")}
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay reservas en esta vista", "No bookings in this view")} />
      )}
    </>
  );
}
