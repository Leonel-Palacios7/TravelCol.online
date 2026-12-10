import Link from 'next/link';
import { LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormAlert } from '@/components/forms/Field';
import { PayInvoiceButton } from '@/components/negocios/PayInvoiceButton';
import { PayPalInvoiceButton, PayPalRetorno } from '@/components/negocios/PayPalInvoice';
import { Suspense } from 'react';
import { AutoRefresh } from '@/components/negocios/AutoRefresh';

import { getT, getIdioma } from '@/lib/i18n/server';
const ABIERTA = new Set(['PENDING', 'OVERDUE']);

const AYUDA: Record<string, string> = {
  PENDING_REVIEW: 'Estamos revisando la información. Te avisaremos por notificación cuando quede aprobado.',
  PENDING_PAYMENT: 'Aprobado. Paga la primera cuota para publicarlo en el directorio.',
  ACTIVE: 'Tu negocio se muestra en el directorio.',
  SUSPENDED: 'Desactivado por una cuota vencida. Al pagarla se reactiva de inmediato.',
  REJECTED: 'No fue aprobado. Revisa la nota del equipo, corrige los datos y escríbenos.',
};

export default async function MisNegociosPage({ searchParams }: { searchParams: Promise<{ cuota?: string; registrado?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  await requireSession('/cuenta/negocios');
  const sp = await searchParams;
  const rows = await apiGet<MyBusiness[]>('/me/businesses');
  const cuotaRetorno = sp.cuota ? rows.flatMap((b) => b.invoices).find((i) => i.id === sp.cuota) : undefined;
  const esperando = !!cuotaRetorno && cuotaRetorno.status !== 'PAID';

  return (
    <>
      <PanelTitle title={t('Mis negocios')} actions={<Link href="/cuenta/negocios/nuevo" className="btn-primary">Registrar negocio</Link>}>
        {t('Publica tu comercio en el directorio con una mensualidad fija.')} <Link href="/para-negocios" className="text-naranja-700 hover:underline">{t('Planes y reglas de pago')}</Link>
      </PanelTitle>
      <Suspense><PayPalRetorno /></Suspense>
      <AutoRefresh active={esperando} />
      {sp.registrado && <div className="mb-4"><FormAlert kind="success">{t('Recibimos tu negocio. Lo revisaremos y te avisaremos por notificación.')}</FormAlert></div>}
      {cuotaRetorno && (
        <div className="mb-4">
          {cuotaRetorno.status === 'PAID' ? (
            <FormAlert kind="success">{t('Pago recibido para la cuota')} {cuotaRetorno.code}{t('. ¡Gracias!')}</FormAlert>
          ) : (
            <p role="status" className="rounded-xl bg-miel-100 px-4 py-3 text-sm">{t('Estamos confirmando tu pago de la cuota')} {cuotaRetorno.code} con Wompi. Esta página se actualiza sola; puede tardar unos segundos.</p>
          )}
        </div>
      )}
      {rows.length ? (
        <div className="space-y-5">
          {rows.map((b) => (
            <article key={b.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-selva-900">{b.name}</h2>
                  <p className="text-sm text-pizarra">{t(b.category.name)} · {b.destination.name} · {t('Plan {plan}', { plan: t(b.plan.name) })} ({b.plan.priceCop === 0 ? t('sin costo') : `${formatCOP(b.plan.priceCop)}${t('/mes')}`})</p>
                  <p className="mt-1 text-sm text-pizarra">{AYUDA[b.status] && t(AYUDA[b.status]!)}</p>
                  {b.paidThrough && <p className="text-xs text-pizarra">{t('Pagado hasta el')} {formatDate(b.paidThrough, idioma)}</p>}
                  {b.reviewNotes && <p className="mt-1 text-sm text-pizarra">{t('Nota del equipo:')} {b.reviewNotes}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={b.status} kind="business" />
                  <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-sm">
                    {b.status === 'ACTIVE' && <Link href={`/negocios/${b.slug}`} className="text-naranja-700 hover:underline">{t('Ver ficha')}</Link>}
                    <Link href={`/cuenta/negocios/${b.id}`} className="text-naranja-700 hover:underline">{t('Editar')}</Link>
                    <Link href={`/cuenta/negocios/${b.id}/verificacion`} className="text-naranja-700 hover:underline">{b.verifiedAt ? t('Verificado ✓') : t('Verificar negocio')}</Link>
                    {b.category.supportsLodging && <Link href={`/cuenta/negocios/${b.id}/cobros`} className="text-naranja-700 hover:underline">{t('Cuenta de cobro')}</Link>}
                    {b.category.supportsLodging && <Link href={`/cuenta/negocios/${b.id}/hospedaje`} className="font-semibold text-naranja-700 hover:underline">{t('Habitaciones y reservas')}</Link>}
                  </div>
                </div>
              </div>
              {b.invoices.length > 0 && (
                <div className="mt-4 overflow-x-auto border-t border-selva-900/10 pt-4">
                  <table className="w-full min-w-[560px] text-sm">
                    <caption className="sr-only">{t('Cuotas de')} {b.name}</caption>
                    <thead className="text-left text-xs text-pizarra">
                      <tr><th className="py-1 pr-3 font-medium">{t('Cuota')}</th><th className="pr-3 font-medium">{t('Periodo')}</th><th className="pr-3 font-medium">{t('Valor')}</th><th className="pr-3 font-medium">{t('Vence')}</th><th className="pr-3 font-medium">{t('Estado')}</th><th /></tr>
                    </thead>
                    <tbody>
                      {b.invoices.map((i) => (
                        <tr key={i.id} className="border-t border-selva-900/5">
                          <td className="py-2 pr-3 font-mono text-xs">{i.code}</td>
                          <td className="pr-3">{formatDate(i.periodStart, idioma)} – {formatDate(i.periodEnd, idioma)}</td>
                          <td className="pr-3 font-semibold">
                            {formatCOP(i.amountCop)}
                            {(i.months ?? 1) > 1 && <span className="block text-xs font-normal text-pizarra">{i.months} meses</span>}
                            {(i.bonusMonths ?? 0) > 0 && <span className="block text-xs font-semibold text-naranja-700">+{i.bonusMonths} {t('de regalo')}</span>}
                          </td>
                          <td className="pr-3">{formatDate(i.dueAt, idioma)}</td>
                          <td className="pr-3">
                            <StatusBadge status={i.status} kind="invoice" />
                            {i.paymentMethod && <span className="ml-1 text-xs text-pizarra">{(LABELS.businessPaymentMethod as Record<string, string>)[i.paymentMethod]}</span>}
                          </td>
                          <td className="py-2 text-right">{ABIERTA.has(i.status) && <div className="flex flex-col items-end gap-1.5"><PayInvoiceButton invoiceId={i.id} small /><PayPalInvoiceButton invoiceId={i.id} /></div>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={t('Aún no tienes negocios registrados')} action={<Link href="/cuenta/negocios/nuevo" className="btn-primary">Registrar mi negocio</Link>}>
          {t('Tiendas, droguerías, panaderías, hospedajes, supermercados… cualquier comercio de Villeta, Sasaima o La Vega puede publicarse.')}
        </EmptyState>
      )}
    </>
  );
}
