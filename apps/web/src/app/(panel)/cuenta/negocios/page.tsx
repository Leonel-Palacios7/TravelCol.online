import Link from 'next/link';
import { labelsFor } from '@travelcol/contracts';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { par, type Par } from '@/lib/i18n/idioma';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormAlert } from '@/components/forms/Field';
import { PayInvoiceButton } from '@/components/negocios/PayInvoiceButton';
import { AutoRefresh } from '@/components/negocios/AutoRefresh';

const ABIERTA = new Set(['PENDING', 'OVERDUE']);

const AYUDA: Record<string, Par> = {
  PENDING_REVIEW: par("Estamos revisando la información. Te avisaremos por notificación cuando quede aprobado.", "We are reviewing the information. We’ll notify you when it is approved."),
  PENDING_PAYMENT: par("Aprobado. Paga la primera cuota para publicarlo en el directorio.", "Approved. Pay the first invoice to publish it in the directory."),
  ACTIVE: par("Tu negocio se muestra en el directorio.", "Your business is shown in the directory."),
  SUSPENDED: par("Desactivado por una cuota vencida. Al pagarla se reactiva de inmediato.", "Deactivated due to an overdue invoice. Paying it reactivates it immediately."),
  REJECTED: par("No fue aprobado. Revisa la nota del equipo, corrige los datos y escríbenos.", "It was not approved. Read the team note, correct the details and write to us."),
};

export default async function MisNegociosPage({ searchParams }: { searchParams: Promise<{ cuota?: string; registrado?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  await requireSession('/cuenta/negocios');
  const sp = await searchParams;
  const rows = await apiGet<MyBusiness[]>('/me/businesses');
  const cuotaRetorno = sp.cuota ? rows.flatMap((b) => b.invoices).find((i) => i.id === sp.cuota) : undefined;
  const esperando = !!cuotaRetorno && cuotaRetorno.status !== 'PAID';

  return (
    <>
      <PanelTitle title={tr("Mis negocios", "My businesses")} actions={<Link href="/cuenta/negocios/nuevo" className="btn-primary">{tr("Registrar negocio", "Register business")}</Link>}>
        {tr("Publica tu comercio en el directorio con una mensualidad fija.", "List your business in the directory for a fixed monthly fee.")} <Link href="/para-negocios" className="text-naranja-700 hover:underline">{tr("Planes y reglas de pago", "Plans and payment rules")}</Link>
      </PanelTitle>
      <AutoRefresh active={esperando} />
      {sp.registrado && <div className="mb-4"><FormAlert kind="success">{tr("Recibimos tu negocio. Lo revisaremos y te avisaremos por notificación.", "We received your business. We’ll review it and notify you.")}</FormAlert></div>}
      {cuotaRetorno && (
        <div className="mb-4">
          {cuotaRetorno.status === 'PAID' ? (
            <FormAlert kind="success">{tr("Pago recibido para la cuota", "Payment received for invoice")} {cuotaRetorno.code}{tr(". ¡Gracias!", ". Thank you!")}</FormAlert>
          ) : (
            <p role="status" className="rounded-xl bg-miel-100 px-4 py-3 text-sm">{tr("Estamos confirmando tu pago de la cuota", "We are confirming your payment for invoice")} {cuotaRetorno.code} con Wompi. Esta página se actualiza sola; puede tardar unos segundos.</p>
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
                  <p className="text-sm text-pizarra">{b.category.name} · {b.destination.name} {tr("· Plan", "· Plan")} {b.plan.name} ({formatCOP(b.plan.priceCop)}/mes)</p>
                  <p className="mt-1 text-sm text-pizarra">{AYUDA[b.status] ? tr(AYUDA[b.status]!) : null}</p>
                  {b.trialEndsAt && b.paidThrough === b.trialEndsAt && new Date(b.trialEndsAt) > new Date()
                    ? <p className="text-xs font-semibold text-selva-700" data-testid="prueba-gratis">{tr(`Prueba gratis de ${b.plan.name} hasta el`, `Free ${b.plan.name} trial until`)} {formatDate(b.trialEndsAt, tr.idioma)}</p>
                    : b.paidThrough && <p className="text-xs text-pizarra">{tr("Pagado hasta el", "Paid until")} {formatDate(b.paidThrough, tr.idioma)}</p>}
                  {b.reviewNotes && <p className="mt-1 text-sm text-pizarra">{tr("Nota del equipo:", "Team note:")} {b.reviewNotes}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={b.status} kind="business" />
                  <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-sm">
                    {b.status === 'ACTIVE' && <Link href={`/negocios/${b.slug}`} className="text-naranja-700 hover:underline">{tr("Ver ficha", "View page")}</Link>}
                    <Link href={`/cuenta/negocios/${b.id}`} className="text-naranja-700 hover:underline">{tr("Editar", "Edit")}</Link>
                    <Link href={`/cuenta/negocios/${b.id}/verificacion`} className="text-naranja-700 hover:underline">{b.verifiedAt ? 'Verificado ✓' : tr("Verificar negocio", "Verify business")}</Link>
                    {b.category.supportsLodging && <Link href={`/cuenta/negocios/${b.id}/hospedaje`} className="font-semibold text-naranja-700 hover:underline">{tr("Habitaciones y reservas", "Rooms and bookings")}</Link>}
                  </div>
                </div>
              </div>
              {b.invoices.length > 0 && (
                <div className="mt-4 overflow-x-auto border-t border-selva-900/10 pt-4">
                  <table className="w-full min-w-[560px] text-sm">
                    <caption className="sr-only">{tr("Cuotas de", "Invoices for")} {b.name}</caption>
                    <thead className="text-left text-xs text-pizarra">
                      <tr><th className="py-1 pr-3 font-medium">{tr("Cuota", "Invoice")}</th><th className="pr-3 font-medium">{tr("Periodo", "Period")}</th><th className="pr-3 font-medium">{tr("Valor", "Amount")}</th><th className="pr-3 font-medium">{tr("Vence", "Due")}</th><th className="pr-3 font-medium">{tr("Estado", "Status")}</th><th /></tr>
                    </thead>
                    <tbody>
                      {b.invoices.map((i) => (
                        <tr key={i.id} className="border-t border-selva-900/5">
                          <td className="py-2 pr-3 font-mono text-xs">{i.code}</td>
                          <td className="pr-3">{formatDate(i.periodStart, tr.idioma)} – {formatDate(i.periodEnd, tr.idioma)}</td>
                          <td className="pr-3 font-semibold">
                            {formatCOP(i.amountCop)}
                            {(i.months ?? 1) > 1 && <span className="block text-xs font-normal text-pizarra">{i.months} {tr("meses", "months")}</span>}
                            {(i.bonusMonths ?? 0) > 0 && <span className="block text-xs font-semibold text-naranja-800">+{i.bonusMonths} {tr("mes de regalo", "free month")}</span>}
                          </td>
                          <td className="pr-3">{formatDate(i.dueAt, tr.idioma)}</td>
                          <td className="pr-3">
                            <StatusBadge status={i.status} kind="invoice" />
                            {i.paymentMethod && <span className="ml-1 text-xs text-pizarra">{(LBL.businessPaymentMethod as Record<string, string>)[i.paymentMethod]}</span>}
                          </td>
                          <td className="py-2 text-right">{ABIERTA.has(i.status) && <PayInvoiceButton invoiceId={i.id} small />}</td>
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
        <EmptyState title={tr("Aún no tienes negocios registrados", "You haven’t registered any businesses yet")} action={<Link href="/cuenta/negocios/nuevo" className="btn-primary">{tr("Registrar mi negocio", "Register my business")}</Link>}>
          {tr("Tiendas, droguerías, panaderías, hospedajes, supermercados… cualquier comercio de Villeta, Sasaima o La Vega puede publicarse.", "Shops, pharmacies, bakeries, lodgings, supermarkets… any business in Villeta, Sasaima or La Vega can be listed.")}
        </EmptyState>
      )}
    </>
  );
}
