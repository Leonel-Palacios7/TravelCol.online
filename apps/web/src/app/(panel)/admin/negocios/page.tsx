import Link from 'next/link';
import { LABELS } from '@travelcol/contracts';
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

import { getT, getIdioma } from '@/lib/i18n/server';
const ESTADOS = ['PENDING_REVIEW', 'PENDING_PAYMENT', 'ACTIVE', 'SUSPENDED', 'REJECTED'] as const;

export default async function AdminNegociosPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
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
        title={t('Directorio de negocios')}
        actions={<><Link href="/admin/negocios/resenas" className="btn-ghost">{t('Reseñas')}</Link><Link href="/admin/negocios/cuotas" className="btn-ghost">Cuotas y pagos</Link></>}
      >
        Aprueba fichas, revisa pagos y desactiva negocios. Un negocio aprobado se publica al pagar su primera cuota; si una cuota queda vencida tras los días de gracia, se desactiva solo.
      </PanelTitle>
      <StatusTabs
        basePath="/admin/negocios"
        current={status}
        options={[
          ...ESTADOS.map((s) => ({ value: s, label: `${LABELS.businessStatus[s]} (${data.byStatus[s] ?? 0})` })),
          { value: 'ALL', label: 'Todos' },
        ]}
      />
      <form action="/admin/negocios" className="mb-4 flex max-w-md gap-2" role="search">
        <input type="hidden" name="status" value={status} />
        <label htmlFor="q" className="sr-only">{t('Buscar por nombre')}</label>
        <input id="q" name="q" defaultValue={q} placeholder={t('Buscar por nombre')} className="input" maxLength={80} />
        <button className="btn-ghost" type="submit">{t('Buscar')}</button>
      </form>
      {data.items.length ? (
        <div className="space-y-3">
          {data.items.map((b) => (
            <article key={b.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-lg font-semibold text-selva-900">{b.name}{b.isDemo && <DemoBadge />}</p>
                  <p className="text-sm text-pizarra">{t(b.category.name)} · {t('Plan {plan}', { plan: t(b.plan.name) })} {b.plan.priceCop === 0 ? `(${t('sin costo')})` : `(${formatCOP(b.plan.priceCop)}${t('/mes')}) · ${b.billingMonths === 1 ? t('paga mes a mes') : t('paga cada {n} meses', { n: b.billingMonths })}`}</p>
                  <p className="text-sm text-pizarra">{b.owner.fullName} · {b.owner.email}</p>
                  <p className="text-xs text-pizarra">
                    {t('Registrado el')} {formatDate(b.createdAt, idioma)}{b.paidThrough ? ` · pagado hasta el ${formatDate(b.paidThrough, idioma)}` : ''}
                    {b._count.invoices > 0 && <span className="font-semibold text-coral-600"> · {b._count.invoices} cuota(s) vencida(s)</span>}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={b.status} kind="business" />
                  {b.status === 'ACTIVE' && <Link href={`/negocios/${b.slug}`} className="text-xs text-naranja-700 hover:underline">{t('Ver ficha pública')}</Link>}
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-sm whitespace-pre-line">{b.description}</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-selva-900/10 pt-4">
                {b.status === 'PENDING_REVIEW' && (
                  <>
                    <ActionDialog label={t('Aprobar')} variant="primary" title={t('Aprobar {p0}', { p0: b.name })} description={t('Al aprobar se emite la primera cuota. El negocio se publica cuando esa cuota se pague.')} endpoint={`/admin/businesses/${b.id}/review`} fixed={{ decision: 'APPROVE' }} fields={[{ name: 'notes', label: 'Notas de verificación', type: 'textarea', required: true, placeholder: 'Ej.: dirección y teléfono confirmados' }]} submitLabel={t('Aprobar')} />
                    <ActionDialog label={t('Rechazar')} variant="danger" title={t('Rechazar {p0}', { p0: b.name })} endpoint={`/admin/businesses/${b.id}/review`} fixed={{ decision: 'REJECT' }} fields={[{ name: 'notes', label: 'Motivo (se envía al dueño)', type: 'textarea', required: true }]} submitLabel={t('Rechazar')} />
                  </>
                )}
                {isAdmin && b.status === 'ACTIVE' && (
                  <ActionDialog label={t('Desactivar')} variant="danger" title={t('Desactivar {p0}', { p0: b.name })} description={t('Deja de mostrarse en el directorio. Se notifica al dueño con el motivo.')} endpoint={`/admin/businesses/${b.id}/status`} method="PATCH" fixed={{ status: 'SUSPENDED' }} fields={[{ name: 'reason', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Desactivar')} />
                )}
                {isAdmin && b.status === 'SUSPENDED' && (
                  <ActionDialog label={t('Reactivar')} variant="primary" title={t('Reactivar {p0}', { p0: b.name })} description={t('Úsalo solo si el negocio está al día o hubo un error. Si tiene cuotas vencidas, se desactivará de nuevo en la siguiente facturación.')} endpoint={`/admin/businesses/${b.id}/status`} method="PATCH" fixed={{ status: 'ACTIVE' }} fields={[{ name: 'reason', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Reactivar')} />
                )}
                {isAdmin && b.status !== 'PENDING_REVIEW' && b.status !== 'REJECTED' && (
                  <>
                    <ActionDialog
                      label={t('Sumar meses')} variant="sol" title={t('Sumar meses a {p0}', { p0: b.name })}
                      description={`Extiende la fecha de publicación pagada${b.paidThrough ? ` (hoy: ${formatDate(b.paidThrough, idioma)})` : ''}. Úsalo para cortesías o pagos registrados por fuera. Se avisa al dueño.`}
                      endpoint={`/admin/businesses/${b.id}/months`}
                      fields={[
                        { name: 'months', label: 'Meses a sumar', type: 'number', required: true, defaultValue: '1', hint: 'Entre 1 y 60.' },
                        { name: 'reason', label: 'Motivo', type: 'textarea', required: true, placeholder: 'Ej.: cortesía por apertura, pago en efectivo del 5 de diciembre' },
                      ]}
                      submitLabel={t('Sumar meses')}
                    />
                    {b.paidThrough && (
                      <ActionDialog
                        label={t('Restar meses')} variant="ghost" title={t('Restar meses a {p0}', { p0: b.name })}
                        description={`Corrige un ajuste equivocado: adelanta la fecha de publicación pagada (hoy: ${formatDate(b.paidThrough, idioma)}). Si queda en el pasado, la facturación emitirá la cuota pendiente.`}
                        endpoint={`/admin/businesses/${b.id}/months`}
                        fields={[
                          { name: 'months', label: 'Meses a restar', type: 'select', required: true, options: [1, 2, 3, 6, 12, 24, 36, 48].map((n) => ({ value: String(-n), label: `${n} ${n === 1 ? 'mes' : 'meses'}` })) },
                          { name: 'reason', label: 'Motivo', type: 'textarea', required: true, placeholder: 'Ej.: se sumaron meses por error' },
                        ]}
                        submitLabel={t('Restar meses')}
                      />
                    )}
                  </>
                )}
                {(b.status === 'PENDING_PAYMENT' || b.status === 'SUSPENDED') && (
                  <Link href={`/admin/negocios/cuotas?status=${b.status === 'SUSPENDED' ? 'OVERDUE' : 'PENDING'}`} className="btn-ghost px-3.5 py-1.5 text-xs">{t('Ver cuotas')}</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={t('No hay negocios en este estado')} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios" params={{ status, q: q || undefined }} />
    </>
  );
}
