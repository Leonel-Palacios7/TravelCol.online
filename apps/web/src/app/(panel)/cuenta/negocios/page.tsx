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

const ABIERTA = new Set(['PENDING', 'OVERDUE']);

const AYUDA: Record<string, string> = {
  PENDING_REVIEW: 'Estamos revisando la información. Te avisaremos por notificación cuando quede aprobado.',
  PENDING_PAYMENT: 'Aprobado. Paga la primera cuota para publicarlo en el directorio.',
  ACTIVE: 'Tu negocio se muestra en el directorio.',
  SUSPENDED: 'Desactivado por una cuota vencida. Al pagarla se reactiva de inmediato.',
  REJECTED: 'No fue aprobado. Revisa la nota del equipo, corrige los datos y escríbenos.',
};

export default async function MisNegociosPage({ searchParams }: { searchParams: Promise<{ cuota?: string; registrado?: string }> }) {
  await requireSession('/cuenta/negocios');
  const sp = await searchParams;
  const rows = await apiGet<MyBusiness[]>('/me/businesses');
  const cuotaRetorno = sp.cuota ? rows.flatMap((b) => b.invoices).find((i) => i.id === sp.cuota) : undefined;
  const esperando = !!cuotaRetorno && cuotaRetorno.status !== 'PAID';

  return (
    <>
      <PanelTitle title="Mis negocios" actions={<Link href="/cuenta/negocios/nuevo" className="btn-primary">Registrar negocio</Link>}>
        Publica tu comercio en el directorio con una mensualidad fija. <Link href="/para-negocios" className="text-naranja-700 hover:underline">Planes y reglas de pago</Link>
      </PanelTitle>
      <Suspense><PayPalRetorno /></Suspense>
      <AutoRefresh active={esperando} />
      {sp.registrado && <div className="mb-4"><FormAlert kind="success">Recibimos tu negocio. Lo revisaremos y te avisaremos por notificación.</FormAlert></div>}
      {cuotaRetorno && (
        <div className="mb-4">
          {cuotaRetorno.status === 'PAID' ? (
            <FormAlert kind="success">Pago recibido para la cuota {cuotaRetorno.code}. ¡Gracias!</FormAlert>
          ) : (
            <p role="status" className="rounded-xl bg-miel-100 px-4 py-3 text-sm">Estamos confirmando tu pago de la cuota {cuotaRetorno.code} con Wompi. Esta página se actualiza sola; puede tardar unos segundos.</p>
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
                  <p className="text-sm text-pizarra">{b.category.name} · {b.destination.name} · Plan {b.plan.name} ({formatCOP(b.plan.priceCop)}/mes)</p>
                  <p className="mt-1 text-sm text-pizarra">{AYUDA[b.status]}</p>
                  {b.paidThrough && <p className="text-xs text-pizarra">Pagado hasta el {formatDate(b.paidThrough)}</p>}
                  {b.reviewNotes && <p className="mt-1 text-sm text-pizarra">Nota del equipo: {b.reviewNotes}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={b.status} kind="business" />
                  <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-sm">
                    {b.status === 'ACTIVE' && <Link href={`/negocios/${b.slug}`} className="text-naranja-700 hover:underline">Ver ficha</Link>}
                    <Link href={`/cuenta/negocios/${b.id}`} className="text-naranja-700 hover:underline">Editar</Link>
                    <Link href={`/cuenta/negocios/${b.id}/verificacion`} className="text-naranja-700 hover:underline">{b.verifiedAt ? 'Verificado ✓' : 'Verificar negocio'}</Link>
                    {b.category.supportsLodging && <Link href={`/cuenta/negocios/${b.id}/cobros`} className="text-naranja-700 hover:underline">Cuenta de cobro</Link>}
                    {b.category.supportsLodging && <Link href={`/cuenta/negocios/${b.id}/hospedaje`} className="font-semibold text-naranja-700 hover:underline">Habitaciones y reservas</Link>}
                  </div>
                </div>
              </div>
              {b.invoices.length > 0 && (
                <div className="mt-4 overflow-x-auto border-t border-selva-900/10 pt-4">
                  <table className="w-full min-w-[560px] text-sm">
                    <caption className="sr-only">Cuotas de {b.name}</caption>
                    <thead className="text-left text-xs text-pizarra">
                      <tr><th className="py-1 pr-3 font-medium">Cuota</th><th className="pr-3 font-medium">Periodo</th><th className="pr-3 font-medium">Valor</th><th className="pr-3 font-medium">Vence</th><th className="pr-3 font-medium">Estado</th><th /></tr>
                    </thead>
                    <tbody>
                      {b.invoices.map((i) => (
                        <tr key={i.id} className="border-t border-selva-900/5">
                          <td className="py-2 pr-3 font-mono text-xs">{i.code}</td>
                          <td className="pr-3">{formatDate(i.periodStart)} – {formatDate(i.periodEnd)}</td>
                          <td className="pr-3 font-semibold">
                            {formatCOP(i.amountCop)}
                            {(i.months ?? 1) > 1 && <span className="block text-xs font-normal text-pizarra">{i.months} meses</span>}
                            {(i.bonusMonths ?? 0) > 0 && <span className="block text-xs font-semibold text-naranja-700">+{i.bonusMonths} de regalo</span>}
                          </td>
                          <td className="pr-3">{formatDate(i.dueAt)}</td>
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
        <EmptyState title="Aún no tienes negocios registrados" action={<Link href="/cuenta/negocios/nuevo" className="btn-primary">Registrar mi negocio</Link>}>
          Tiendas, droguerías, panaderías, hospedajes, supermercados… cualquier comercio de Villeta, Sasaima o La Vega puede publicarse.
        </EmptyState>
      )}
    </>
  );
}
