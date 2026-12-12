import Link from 'next/link';
import { labelsFor } from '@travelcol/contracts';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDate } from '@/lib/format';
import type { AdminBusinessRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { ActionDialog } from '@/components/panel/ActionDialog';

const ESTADOS = ['PENDING_REVIEW', 'PENDING_PAYMENT', 'ACTIVE', 'SUSPENDED', 'REJECTED'] as const;

export default async function AdminNegociosPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const user = await requireSession('/admin/negocios', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status ?? 'PENDING_REVIEW';
  const q = (sp.q ?? '').slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const params = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (status !== 'ALL') params.set('status', status);
  if (q) params.set('q', q);
  const data = await apiGet<Paged<AdminBusinessRow> & { byStatus: Record<string, number> }>(`/admin/businesses?${params}`);
  const isAdmin = user.role === 'ADMIN';

  return (
    <>
      <PanelTitle
        title={tr("Directorio de negocios", "Business directory")}
        actions={<><Link href="/admin/negocios/resenas" className="btn-ghost">{tr("Reseñas", "Reviews")}</Link><Link href="/admin/negocios/cuotas" className="btn-ghost">{tr("Cuotas y pagos", "Invoices and payments")}</Link></>}
      >
        {tr('Aprueba fichas, revisa pagos y desactiva negocios. Un negocio aprobado se publica al pagar su primera cuota; si una cuota queda vencida tras los días de gracia, se desactiva solo.', 'Approve listings, review payments and deactivate businesses. An approved business is published when it pays its first fee; if a fee stays overdue after the grace days, it is deactivated automatically.')}
      </PanelTitle>
      <StatusTabs
        basePath="/admin/negocios"
        current={status}
        options={[
          ...ESTADOS.map((s) => ({ value: s, label: `${LBL.businessStatus[s]} (${data.byStatus[s] ?? 0})` })),
          { value: 'ALL', label: tr("Todos", "All") },
        ]}
      />
      <form action="/admin/negocios" className="mb-4 flex max-w-md gap-2" role="search">
        <input type="hidden" name="status" value={status} />
        <label htmlFor="q" className="sr-only">{tr("Buscar por nombre", "Search by name")}</label>
        <input id="q" name="q" defaultValue={q} placeholder={tr("Buscar por nombre", "Search by name")} className="input" maxLength={80} />
        <button className="btn-ghost" type="submit">{tr("Buscar", "Search")}</button>
      </form>
      {data.items.length ? (
        <div className="space-y-3">
          {data.items.map((b) => (
            <article key={b.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-selva-900">{b.name}{b.isDemo && <DemoBadge />}</p>
                  {b.isOnline && b.domain && (
                    <p className="text-sm text-anil-700" data-testid="admin-en-linea">
                      {tr("En línea ·", "Online ·")} <a href={`https://${b.domain}`} target="_blank" rel="noopener noreferrer" className="underline">{b.domain}</a> · {b.domainVerifiedAt ? tr('dominio verificado', 'domain verified') : tr('dominio sin verificar', 'domain not verified')}
                    </p>
                  )}
                  <p className="text-sm text-pizarra">{b.category.name} {tr("· Plan", "· Plan")} {b.plan.name} ({formatCOP(b.plan.priceCop)}{tr('/mes', '/mo')}){b.billingMonths && b.billingMonths > 1 ? tr(` · paga cada ${b.billingMonths} meses`, ` · pays every ${b.billingMonths} months`) : ''}</p>
                  <p className="text-sm text-pizarra">{b.owner.fullName} · {b.owner.email}</p>
                  <p className="text-xs text-pizarra">
                    {tr("Registrado el", "Registered on")} {formatDate(b.createdAt, tr.idioma)}{b.paidThrough ? ` · pagado hasta el ${formatDate(b.paidThrough, tr.idioma)}` : ''}
                    {b._count.invoices > 0 && <span className="font-semibold text-coral-600"> · {b._count.invoices} {tr("cuota(s) vencida(s)", "overdue invoice(s)")}</span>}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={b.status} kind="business" />
                  {b.status === 'ACTIVE' && <Link href={`/negocios/${b.slug}`} className="text-xs text-naranja-700 hover:underline">{tr("Ver ficha pública", "View public page")}</Link>}
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-sm whitespace-pre-line">{b.description}</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-selva-900/10 pt-4">
                {b.status === 'PENDING_REVIEW' && (
                  <>
                    <ActionDialog label={tr("Aprobar", "Approve")} variant="primary" title={`Aprobar ${b.name}`} description={tr("Al aprobar se emite la primera cuota. El negocio se publica cuando esa cuota se pague.", "Approving issues the first invoice. The business is published once that invoice is paid.")} endpoint={`/admin/businesses/${b.id}/review`} fixed={{ decision: 'APPROVE' }} fields={[{ name: 'notes', label: tr("Notas de verificación", "Verification notes"), type: 'textarea', required: true, placeholder: tr("Ej.: dirección y teléfono confirmados", "E.g.: address and phone confirmed") }]} submitLabel={tr("Aprobar", "Approve")} />
                    <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={`Rechazar ${b.name}`} endpoint={`/admin/businesses/${b.id}/review`} fixed={{ decision: 'REJECT' }} fields={[{ name: 'notes', label: tr("Motivo (se envía al dueño)", "Reason (sent to the owner)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                  </>
                )}
                {isAdmin && b.status === 'ACTIVE' && (
                  <ActionDialog label={tr("Desactivar", "Deactivate")} variant="danger" title={`Desactivar ${b.name}`} description={tr("Deja de mostrarse en el directorio. Se notifica al dueño con el motivo.", "It stops showing in the directory. The owner is notified with the reason.")} endpoint={`/admin/businesses/${b.id}/status`} method="PATCH" fixed={{ status: 'SUSPENDED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Desactivar", "Deactivate")} />
                )}
                {isAdmin && b.status === 'SUSPENDED' && (
                  <ActionDialog label={tr("Reactivar", "Reactivate")} variant="primary" title={`Reactivar ${b.name}`} description={tr("Úsalo solo si el negocio está al día o hubo un error. Si tiene cuotas vencidas, se desactivará de nuevo en la siguiente facturación.", "Use it only if the business is up to date or there was an error. If it has overdue invoices, it will be deactivated again at the next billing run.")} endpoint={`/admin/businesses/${b.id}/status`} method="PATCH" fixed={{ status: 'ACTIVE' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Reactivar", "Reactivate")} />
                )}
                {isAdmin && b.status !== 'PENDING_REVIEW' && b.status !== 'REJECTED' && (
                  <ActionDialog
                    label={tr("Sumar o restar meses", "Add or remove months")}
                    title={`Ajustar meses de ${b.name}`}
                    description={`Pagado hasta: ${b.paidThrough ? formatDate(b.paidThrough, tr.idioma) : 'sin meses pagados'}. Escribe un número positivo para sumar (cortesía, pago fuera de la plataforma) o negativo para restar (corregir un error). Queda registrado con tu nombre y se avisa al dueño.`}
                    endpoint={`/admin/businesses/${b.id}/months`}
                    fields={[
                      { name: 'months', label: tr("Meses (ej.: 3 para sumar, -1 para restar)", "Months (e.g.: 3 to add, -1 to remove)"), type: 'number', required: true, placeholder: '1' },
                      { name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true, placeholder: tr("Ej.: cortesía por apertura / corrección de pago duplicado", "E.g.: opening courtesy / duplicate payment correction") },
                    ]}
                    submitLabel="Aplicar ajuste"
                  />
                )}
                {(b.status === 'PENDING_PAYMENT' || b.status === 'SUSPENDED') && (
                  <Link href={`/admin/negocios/cuotas?status=${b.status === 'SUSPENDED' ? 'OVERDUE' : 'PENDING'}`} className="btn-ghost px-3.5 py-1.5 text-xs">{tr("Ver cuotas", "View invoices")}</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay negocios en este estado", "No businesses with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios" params={{ status, q: q || undefined }} />
    </>
  );
}
