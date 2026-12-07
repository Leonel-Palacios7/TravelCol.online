import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP } from '@/lib/format';
import type { LodgingBookingRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { EstadoHospedaje, fechaCorta } from '@/components/hospedaje/EstadoHospedaje';

/** Liquidaciones a hoteles: sin comisión; el total menos el costo real de Wompi. */
export default async function AdminHospedajePage({ searchParams }: { searchParams: Promise<{ payout?: string }> }) {
  const user = await requireSession('/admin/hospedaje', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const payout = sp.payout === 'PAID' ? 'PAID' : sp.payout === 'ALL' ? 'ALL' : 'PENDING';
  const rows = await apiGet<LodgingBookingRow[]>(`/admin/lodging-bookings${payout === 'ALL' ? '' : `?payout=${payout}`}`);
  const pendiente = rows.filter((r) => r.payout?.status === 'PENDING').reduce((s, r) => s + r.totalCop, 0);

  return (
    <>
      <PanelTitle title="Pagos a hoteles">
        Reservas de hospedaje cobradas con Wompi. TravelCol no cobra comisión: transfiere al hotel el total menos el costo que cobró Wompi (consúltalo en el panel de Wompi por la referencia). Lo usual es liquidar después de la llegada del huésped.
      </PanelTitle>
      {payout === 'PENDING' && <p className="mb-4 text-sm text-pizarra">Total cobrado por liquidar: <strong className="text-selva-900">{formatCOP(pendiente)}</strong> (antes del costo de Wompi).</p>}
      <StatusTabs basePath="/admin/hospedaje" current={payout} param="payout" options={[{ value: 'PENDING', label: 'Por liquidar' }, { value: 'PAID', label: 'Liquidadas' }, { value: 'ALL', label: 'Todas' }]} />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr>
                <th className="px-4 py-2 font-medium">Reserva</th><th className="px-2 font-medium">Hotel</th><th className="px-2 font-medium">Fechas</th>
                <th className="px-2 font-medium">Cobrado</th><th className="px-2 font-medium">Pago Wompi</th><th className="px-2 font-medium">Liquidación</th><th className="px-4" />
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
                  <td className="px-2 py-3">{fechaCorta(r.checkIn)} → {fechaCorta(r.checkOut)}</td>
                  <td className="px-2 py-3 font-semibold">{formatCOP(r.totalCop)}</td>
                  <td className="px-2 py-3 text-xs">{r.payment ? <><p className="font-mono">{r.payment.reference}</p><p className="text-pizarra">{r.payment.paymentMethodType} · {r.payment.providerTransactionId}</p></> : '—'}</td>
                  <td className="px-2 py-3 text-xs">
                    {r.payout?.status === 'PAID' ? (
                      <><p className="font-semibold text-selva-900">{formatCOP(r.payout.payoutCop ?? 0)}</p><p className="text-pizarra">Costo Wompi {formatCOP(r.payout.feeCop ?? 0)} · Ref. {r.payout.reference}</p></>
                    ) : 'Pendiente'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {user.role === 'ADMIN' && r.payout?.status === 'PENDING' && (
                      <ActionDialog
                        label="Registrar transferencia"
                        variant="primary"
                        title={`Liquidar ${r.code}`}
                        description={`Cobrado: ${formatCOP(r.totalCop)}. Escribe el costo que cobró Wompi por esta transacción y la referencia de la transferencia al hotel. Se transfiere el total menos ese costo.`}
                        endpoint={`/admin/lodging-bookings/${r.id}/payout`}
                        fields={[{ name: 'feeCop', label: 'Costo de Wompi (COP)', type: 'number', required: true }, { name: 'reference', label: 'Referencia de la transferencia', required: true }]}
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
        <EmptyState title="No hay reservas en este estado" />
      )}
    </>
  );
}
