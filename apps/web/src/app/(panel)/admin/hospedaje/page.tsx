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

import { getT, getIdioma } from '@/lib/i18n/server';
/** Liquidaciones a hoteles: sin comisión; el total menos el costo real de Wompi. */
export default async function AdminHospedajePage({ searchParams }: { searchParams: Promise<{ payout?: string; refund?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const user = await requireSession('/admin/hospedaje', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const payout = sp.payout === 'PAID' ? 'PAID' : sp.payout === 'ALL' ? 'ALL' : sp.payout === 'REFUND' ? 'REFUND' : 'PENDING';
  const qs = payout === 'ALL' ? '' : payout === 'REFUND' ? '?refund=REQUESTED' : `?payout=${payout}`;
  const rows = await apiGet<LodgingBookingRow[]>(`/admin/lodging-bookings${qs}`);
  // Al hotel le corresponde lo cobrado menos lo devuelto al huésped (antes del costo de Wompi).
  const retenido = (r: LodgingBookingRow) => r.totalCop - (r.refund?.cop ?? 0);
  const pendiente = rows.filter((r) => r.payout?.status === 'PENDING').reduce((s, r) => s + retenido(r), 0);

  return (
    <>
      <PanelTitle title={t('Pagos a hoteles')}>
        {t('Reservas de hospedaje cobradas con Wompi. TravelCol no cobra comisión: transfiere al hotel el total menos el costo que cobró Wompi (consúltalo en el panel de Wompi por la referencia). Lo usual es liquidar después de la llegada del huésped.')}
      </PanelTitle>
      {payout === 'PENDING' && <p className="mb-4 text-sm text-pizarra">{t('Total cobrado por liquidar:')} <strong className="text-selva-900">{formatCOP(pendiente)}</strong> {t('(antes del costo de Wompi).')}</p>}
      <StatusTabs basePath="/admin/hospedaje" current={payout} param="payout" options={[{ value: 'PENDING', label: 'Por liquidar' }, { value: 'REFUND', label: 'Reembolsos por hacer' }, { value: 'PAID', label: 'Liquidadas' }, { value: 'ALL', label: 'Todas' }]} />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr>
                <th className="px-4 py-2 font-medium">{t('Reserva')}</th><th className="px-2 font-medium">{t('Hotel')}</th><th className="px-2 font-medium">{t('Fechas')}</th>
                <th className="px-2 font-medium">{t('Cobrado')}</th><th className="px-2 font-medium">{t('Pago Wompi')}</th><th className="px-2 font-medium">{t('Liquidación')}</th><th className="px-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-selva-900/5 align-top">
                  <td className="px-4 py-3"><p className="font-mono text-xs">{r.code}</p><EstadoHospedaje status={r.status} className="mt-1" /></td>
                  <td className="px-2 py-3">
                    {r.business ? <Link href={`/negocios/${r.business.slug}`} className="font-medium hover:underline">{r.business.name}</Link> : r.businessName}
                    <p className="text-xs text-pizarra">{t(r.roomName)}{r.business ? ` · ${r.business.phone}` : ''}</p>
                  </td>
                  <td className="px-2 py-3">{fechaCorta(r.checkIn, idioma)} → {fechaCorta(r.checkOut, idioma)}</td>
                  <td className="px-2 py-3 font-semibold">
                    {formatCOP(r.totalCop)}
                    {r.refund && (
                      <p className="text-xs font-normal text-pizarra">
                        Devolver {formatCOP(r.refund.cop)} ({r.refund.percent} %){r.refund.status === 'EXECUTED' ? ` · hecho, ref. ${r.refund.reference}` : r.refund.status === 'REQUESTED' ? ' · pendiente' : ''}
                      </p>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs">{r.payment ? <><p className="font-mono">{r.payment.reference}</p><p className="text-pizarra">{r.payment.paymentMethodType} · {r.payment.providerTransactionId}</p></> : '—'}</td>
                  <td className="px-2 py-3 text-xs">
                    {r.payout?.status === 'PAID' ? (
                      <><p className="font-semibold text-selva-900">{formatCOP(r.payout.payoutCop ?? 0)}</p><p className="text-pizarra">Costo Wompi {formatCOP(r.payout.feeCop ?? 0)} · Ref. {r.payout.reference}</p></>
                    ) : r.payout?.status === 'PENDING' ? 'Pendiente' : '—'}
                  </td>
                  <td className="space-y-2 px-4 py-3 text-right">
                    {user.role === 'ADMIN' && r.refund?.status === 'REQUESTED' && (
                      <ActionDialog
                        label={t('Registrar reembolso')}
                        variant="danger"
                        title={t('Reembolso de {p0}', { p0: r.code })}
                        description={`Haz la devolución de ${formatCOP(r.refund.cop)} en el panel de Wompi (transacción ${r.payment?.providerTransactionId ?? 'del pago'}) y escribe aquí su referencia. El huésped recibirá un aviso.`}
                        endpoint={`/admin/lodging-bookings/${r.id}/refund`}
                        fields={[{ name: 'reference', label: 'Referencia del reembolso en Wompi', required: true }]}
                        submitLabel={t('Registrar')}
                      />
                    )}
                    {user.role === 'ADMIN' && r.payout?.status === 'PENDING' && (
                      <ActionDialog
                        label={t('Registrar transferencia')}
                        variant="primary"
                        title={t('Liquidar {p0}', { p0: r.code })}
                        description={`Corresponde al hotel: ${formatCOP(retenido(r))}${r.refund ? ` (cobrado ${formatCOP(r.totalCop)} menos ${formatCOP(r.refund.cop)} devueltos)` : ''}. Escribe el costo que cobró Wompi por esta transacción y la referencia de la transferencia al hotel. Se transfiere ese valor menos el costo.`}
                        endpoint={`/admin/lodging-bookings/${r.id}/payout`}
                        fields={[{ name: 'feeCop', label: 'Costo de Wompi (COP)', type: 'number', required: true }, { name: 'reference', label: 'Referencia de la transferencia', required: true }]}
                        submitLabel={t('Registrar')}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={t('No hay reservas en este estado')} />
      )}
    </>
  );
}
