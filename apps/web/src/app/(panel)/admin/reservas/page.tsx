import Link from 'next/link';
import { BOOKING_STATUSES, labelsFor } from '@travelcol/contracts';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDateTime } from '@/lib/format';
import { PanelTitle, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row {
  id: string; code: string; status: string; serviceTitle: string; startsAt: string; participantsCount: number; totalCop: number; commissionCop: number;
  needsAttention: boolean; createdAt: string; user: { email: string; fullName: string }; provider: { businessName: string }; payments: Array<{ status: string; reference: string }>;
}

export default async function ReservasAdmin({ searchParams }: { searchParams: Promise<{ status?: string; attention?: string; page?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const user = await requireSession('/admin/reservas', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const q = new URLSearchParams({ page: sp.page ?? '1' });
  if (sp.status && (BOOKING_STATUSES as readonly string[]).includes(sp.status)) q.set('status', sp.status);
  if (sp.attention === 'true') q.set('attention', 'true');
  const data = await apiGet<{ items: Row[]; total: number; page: number; pageSize: number }>(`/admin/bookings?${q}`);
  return (
    <>
      <PanelTitle title={tr("Reservas", "Bookings")}>{tr('«Requiere atención» marca pagos aprobados que llegaron tarde o con inconsistencias; resuélvelos manualmente.', '“Needs attention” flags approved payments that arrived late or with inconsistencies; resolve them manually.')}</PanelTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/reservas" className={`rounded-full px-3.5 py-1.5 text-sm ${!sp.status && !sp.attention ? 'bg-naranja-500 text-tinta' : 'bg-white shadow-tarjeta'}`}>{tr("Todas", "All")}</Link>
        <Link href="/admin/reservas?attention=true" className={`rounded-full px-3.5 py-1.5 text-sm ${sp.attention === 'true' ? 'bg-naranja-500 text-tinta' : 'bg-white shadow-tarjeta'}`}>{tr("Requieren atención", "Need attention")}</Link>
        {BOOKING_STATUSES.map((s) => (
          <Link key={s} href={`/admin/reservas?status=${s}`} className={`rounded-full px-3.5 py-1.5 text-sm ${sp.status === s ? 'bg-naranja-500 text-tinta' : 'bg-white shadow-tarjeta'}`}>{LBL.bookingStatus[s]}</Link>
        ))}
      </div>
      <TableCard>
        <thead><tr><th>{tr("Código", "Code")}</th><th>{tr("Experiencia", "Experience")}</th><th>{tr("Turista", "Traveler")}</th><th>{tr("Fecha", "Date")}</th><th>Total</th><th>{tr("Pago", "Payment")}</th><th>{tr("Estado", "Status")}</th><th></th></tr></thead>
        <tbody>
          {data.items.map((b) => (
            <tr key={b.id} className={b.needsAttention ? 'bg-miel-100/60' : undefined}>
              <td className="font-mono text-xs">{b.code}{b.needsAttention && <span className="block font-sans font-semibold text-tierra-600">{tr("Requiere atención", "Needs attention")}</span>}</td>
              <td>{b.serviceTitle}<span className="block text-xs text-pizarra">{b.provider.businessName}</span></td>
              <td>{b.user.fullName}<span className="block text-xs text-pizarra">{b.user.email}</span></td>
              <td className="whitespace-nowrap">{formatDateTime(b.startsAt, tr.idioma)}<span className="block text-xs text-pizarra">{b.participantsCount} {tr("pers.", "ppl.")}</span></td>
              <td>{formatCOP(b.totalCop)}<span className="block text-xs text-pizarra">{tr("Com.", "Comm.")} {formatCOP(b.commissionCop)}</span></td>
              <td>{b.payments[0] ? <StatusBadge status={b.payments[0].status} /> : '—'}</td>
              <td><StatusBadge status={b.status} /></td>
              <td>
                {user.role === 'ADMIN' && (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                  <ActionDialog label={tr("Cancelar", "Cancel")} variant="danger" title={`Cancelar ${b.code}`} description={tr("Cancelación administrativa con reembolso del 100 % si hay pago aprobado. Queda en auditoría.", "Administrative cancellation with a 100% refund if there is an approved payment. It is recorded in the audit log.")} endpoint={`/admin/bookings/${b.id}/cancel`} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Cancelar reserva", "Cancel booking")} />
                )}
              </td>
            </tr>
          ))}
          {!data.items.length && <tr><td colSpan={8} className="text-pizarra">{tr("Sin reservas.", "No bookings.")}</td></tr>}
        </tbody>
      </TableCard>
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/reservas" params={{ status: sp.status, attention: sp.attention }} />
    </>
  );
}
