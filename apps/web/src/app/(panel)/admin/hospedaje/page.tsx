import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { formatCOP } from '@/lib/format';
import type { LodgingBookingRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { EstadoHospedaje, fechaCorta } from '@/components/hospedaje/EstadoHospedaje';

/** Liquidaciones a hoteles: lo retenido menos la comisión (8 %, todos los planes) y el costo real de Wompi. */
export default async function AdminHospedajePage({ searchParams }: { searchParams: Promise<{ payout?: string; refund?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/hospedaje', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const payout = sp.payout === 'PAID' ? 'PAID' : sp.payout === 'ALL' ? 'ALL' : sp.payout === 'REFUND' ? 'REFUND' : 'PENDING';
  const qs = payout === 'ALL' ? '' : payout === 'REFUND' ? '?refund=REQUESTED' : `?payout=${payout}`;
  const rows = await apiGet<LodgingBookingRow[]>(`/admin/lodging-bookings${qs}`);
  // Al hotel le corresponde lo cobrado menos lo devuelto al huésped (antes del costo de Wompi).
  const retenido = (r: LodgingBookingRow) => r.totalCop - (r.refund?.cop ?? 0);
  const comision = (r: LodgingBookingRow) => r.payout?.commissionCop ?? 0;
  const pct = (r: LodgingBookingRow) => `${((r.payout?.commissionBps ?? 0) / 100).toLocaleString('es-CO')} %`;
  const pendiente = rows.filter((r) => r.payout?.status === 'PENDING').reduce((s, r) => s + retenido(r), 0);

  return (
    <>
      <PanelTitle title={tr("Pagos a hoteles", "Hotel payouts")}>
        {tr("Reservas de hospedaje cobradas con Wompi. La comisión es 8 % para todos los planes (la que aplicaba al reservar queda guardada en cada reserva). Se transfiere al hotel lo retenido menos la comisión y el costo que cobró Wompi (consúltalo en el panel de Wompi por la referencia). Lo usual es liquidar después de la llegada del huésped.", "Lodging bookings charged through Wompi. Commission is 8% on every plan (the rate at booking time is stored on each booking). The hotel receives the retained amount minus the commission and the Wompi fee (check it in the Wompi dashboard by reference). Usually paid out after the guest arrives.")}
      </PanelTitle>
      {payout === 'PENDING' && <p className="mb-4 text-sm text-pizarra">{tr("Total cobrado por liquidar:", "Total charged pending payout:")} <strong className="text-selva-900">{formatCOP(pendiente)}</strong> {tr('(antes del costo de Wompi).', '(before the Wompi fee).')}</p>}
      <StatusTabs basePath="/admin/hospedaje" current={payout} param="payout" options={[{ value: 'PENDING', label: tr("Por liquidar", "Pending payout") }, { value: 'REFUND', label: tr("Reembolsos por hacer", "Refunds to make") }, { value: 'PAID', label: tr("Liquidadas", "Paid out") }, { value: 'ALL', label: tr("Todas", "All") }]} />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr>
                <th className="px-4 py-2 font-medium">{tr("Reserva", "Booking")}</th><th className="px-2 font-medium">{tr("Hotel", "Hotel")}</th><th className="px-2 font-medium">{tr("Fechas", "Dates")}</th>
                <th className="px-2 font-medium">{tr("Cobrado", "Charged")}</th><th className="px-2 font-medium">{tr("Pago Wompi", "Wompi payment")}</th><th className="px-2 font-medium">{tr("Liquidación", "Payout")}</th><th className="px-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-selva-900/5 align-top">
                  <td className="px-4 py-3"><p className="font-mono text-xs">{r.code}</p><EstadoHospedaje status={r.status} className="mt-1" /></td>
                  <td className="px-2 py-3">
                    {r.business ? <Link href={`/negocios/${r.business.slug}`} className="font-medium hover:underline">{r.business.name}</Link> : r.businessName}
                    <p className="text-xs text-pizarra">{r.roomName}{r.business ? ` · ${r.business.phone}` : ''}</p>
                  </td>
                  <td className="px-2 py-3">{fechaCorta(r.checkIn, tr.idioma)} → {fechaCorta(r.checkOut, tr.idioma)}</td>
                  <td className="px-2 py-3 font-semibold">
                    {formatCOP(r.totalCop)}
                    {r.refund && (
                      <p className="text-xs font-normal text-pizarra">
                        {tr("Devolver", "Refund")} {formatCOP(r.refund.cop)} ({r.refund.percent} %){r.refund.status === 'EXECUTED' ? ` · hecho, ref. ${r.refund.reference}` : r.refund.status === 'REQUESTED' ? ' · pendiente' : ''}
                      </p>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs">{r.payment ? <><p className="font-mono">{r.payment.reference}</p><p className="text-pizarra">{r.payment.paymentMethodType} · {r.payment.providerTransactionId}</p></> : '—'}</td>
                  <td className="px-2 py-3 text-xs">
                    {r.payout?.status === 'PAID' ? (
                      <><p className="font-semibold text-selva-900">{formatCOP(r.payout.payoutCop ?? 0)}</p><p className="text-pizarra">{comision(r) > 0 && <>{tr("Comisión", "Commission")} {formatCOP(comision(r))} · </>}{tr("Costo Wompi", "Wompi fee")} {formatCOP(r.payout.feeCop ?? 0)} {tr("· Ref.", "· Ref.")} {r.payout.reference}</p></>
                    ) : r.payout?.status === 'PENDING' ? 'Pendiente' : '—'}
                  </td>
                  <td className="space-y-2 px-4 py-3 text-right">
                    {user.role === 'ADMIN' && r.refund?.status === 'REQUESTED' && (
                      <ActionDialog
                        label={tr("Registrar reembolso", "Record refund")}
                        variant="danger"
                        title={`Reembolso de ${r.code}`}
                        description={tr(`Haz la devolución de ${formatCOP(r.refund.cop)} en el panel de Wompi (transacción ${r.payment?.providerTransactionId ?? 'del pago'}) y escribe aquí su referencia. El huésped recibirá un aviso.`, `Refund ${formatCOP(r.refund.cop)} in the Wompi dashboard (transaction ${r.payment?.providerTransactionId ?? 'of the payment'}) and enter its reference here. The guest will be notified.`)}
                        endpoint={`/admin/lodging-bookings/${r.id}/refund`}
                        fields={[{ name: 'reference', label: tr("Referencia del reembolso en Wompi", "Wompi refund reference"), required: true }]}
                        submitLabel="Registrar"
                      />
                    )}
                    {user.role === 'ADMIN' && r.payout?.status === 'PENDING' && (
                      <ActionDialog
                        label={tr("Registrar transferencia", "Record transfer")}
                        variant="primary"
                        title={`Liquidar ${r.code}`}
                        description={tr(`Corresponde al hotel: ${formatCOP(retenido(r) - comision(r))}${r.refund ? ` (cobrado ${formatCOP(r.totalCop)} menos ${formatCOP(r.refund.cop)} devueltos)` : ''}${comision(r) > 0 ? `, ya descontada la comisión de ${pct(r)} (${formatCOP(comision(r))})` : ''}. Escribe el costo que cobró Wompi por esta transacción y la referencia de la transferencia al hotel. Se transfiere ese valor menos el costo.`, `Due to the hotel: ${formatCOP(retenido(r) - comision(r))}${r.refund ? ` (charged ${formatCOP(r.totalCop)} minus ${formatCOP(r.refund.cop)} refunded)` : ''}${comision(r) > 0 ? `, after the ${pct(r)} commission (${formatCOP(comision(r))})` : ''}. Enter the fee Wompi charged for this transaction and the reference of the transfer to the hotel. That amount minus the fee is transferred.`)}
                        endpoint={`/admin/lodging-bookings/${r.id}/payout`}
                        fields={[{ name: 'feeCop', label: tr("Costo de Wompi (COP)", "Wompi fee (COP)"), type: 'number', required: true }, { name: 'reference', label: tr("Referencia de la transferencia", "Transfer reference"), required: true }]}
                        submitLabel="Registrar"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={tr("No hay reservas en este estado", "No bookings with this status")} />
      )}
    </>
  );
}
