import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { formatCOP, formatDate } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row {
  id: string; slug: string; title: string; summary: string; status: string; priceCop: number; isDemo: boolean; updatedAt: string; rejectionReason: string | null;
  provider: { businessName: string; rntVerifiedAt: string | null; status: string }; category: { name: string }; _count: { media: number; availability: number };
}

export default async function ServiciosAdmin({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const tr = await getTr();
  const sp = await searchParams;
  const status = sp.status ?? 'IN_REVIEW';
  const data = await apiGet<{ items: Row[]; total: number; page: number; pageSize: number }>(`/admin/services?status=${status}&page=${sp.page ?? 1}`);
  return (
    <>
      <PanelTitle title={tr("Moderación de experiencias", "Experience moderation")}>{tr("Revisa veracidad, fotos, precio, política y que el proveedor tenga RNT verificado antes de publicar.", "Check accuracy, photos, price, policy and that the provider has a verified RNT before publishing.")}</PanelTitle>
      <StatusTabs basePath="/admin/servicios" current={status} options={[{ value: 'IN_REVIEW', label: tr("En revisión", "In review") }, { value: 'PUBLISHED', label: tr("Publicadas", "Published") }, { value: 'REJECTED', label: tr("Rechazadas", "Rejected") }, { value: 'DRAFT', label: tr("Borradores", "Drafts") }, { value: 'ARCHIVED', label: tr("Archivadas", "Archived") }]} />
      {data.items.length ? (
        <div className="space-y-3">
          {data.items.map((s) => (
            <article key={s.id} className="card flex flex-wrap items-start gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-selva-900">{s.title} {s.isDemo && <DemoBadge />}</p>
                <p className="text-sm text-pizarra">{s.provider.businessName} · {s.category.name} · {formatCOP(s.priceCop)} · {s._count.media} {tr("fotos ·", "photos ·")} {s._count.availability} {tr("fechas ·", "dates ·")} {formatDate(s.updatedAt, tr.idioma)}</p>
                <p className="mt-1 text-sm">{s.summary}</p>
                {!s.provider.rntVerifiedAt && <p className="mt-1 text-xs font-semibold text-coral-600">{tr("El proveedor no tiene RNT verificado.", "The provider does not have a verified RNT.")}</p>}
                {s.rejectionReason && <p className="mt-1 text-xs text-pizarra">{tr("Motivo:", "Reason:")} {s.rejectionReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={s.status} />
                {s.status === 'PUBLISHED' && <Link href={`/experiencias/${s.slug}`} className="btn-ghost px-3.5 py-1.5 text-xs">{tr("Ver", "View")}</Link>}
                {s.status === 'IN_REVIEW' && <ActionDialog label={tr("Publicar", "Publish")} variant="primary" title={tr("Publicar experiencia", "Publish experience")} description={tr("Quedará visible y reservable en el catálogo.", "It will be visible and bookable in the catalog.")} endpoint={`/admin/services/${s.id}/moderation`} fixed={{ decision: 'PUBLISH' }} submitLabel={tr("Publicar", "Publish")} />}
                {s.status === 'IN_REVIEW' && <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={tr("Rechazar experiencia", "Reject experience")} endpoint={`/admin/services/${s.id}/moderation`} fixed={{ decision: 'REJECT' }} fields={[{ name: 'reason', label: tr("Motivo (se informa al proveedor)", "Reason (shared with the provider)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />}
                {s.status === 'PUBLISHED' && <ActionDialog label={tr("Archivar", "Archive")} variant="danger" title={tr("Retirar del catálogo", "Remove from catalog")} endpoint={`/admin/services/${s.id}/moderation`} fixed={{ decision: 'ARCHIVE' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Archivar", "Archive")} />}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay experiencias en este estado", "No experiences with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/servicios" params={{ status }} />
    </>
  );
}
