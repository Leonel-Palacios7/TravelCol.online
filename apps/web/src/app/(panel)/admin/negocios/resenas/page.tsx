import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { AdminBusinessReviewRow, Paged } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { Pager, StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { Estrellas } from '@/components/negocios/Estrellas';
import { Foto } from '@/components/ui/Foto';

/** Moderación de reseñas de negocios: ocultar o volver a publicar (recalcula la calificación). */
export default async function AdminResenasNegociosPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const tr = await getTr();
  await requireSession('/admin/negocios/resenas', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const status = sp.status ?? 'ALL';
  const page = Math.max(1, Number(sp.page) || 1);
  const params = new URLSearchParams({ page: String(page), pageSize: '30' });
  if (status !== 'ALL') params.set('status', status);
  const data = await apiGet<Paged<AdminBusinessReviewRow>>(`/admin/business-reviews?${params}`);

  return (
    <>
      <PanelTitle title={tr("Reseñas de negocios", "Business reviews")} actions={<Link href="/admin/negocios" className="btn-ghost">{tr("Volver al directorio", "Back to the directory")}</Link>}>
        Las reseñas se publican de inmediato; las que contienen enlaces quedan ocultas hasta revisarlas. Ocultar una reseña recalcula la calificación del negocio.
      </PanelTitle>
      <StatusTabs
        basePath="/admin/negocios/resenas"
        current={status}
        options={[
          { value: 'ALL', label: tr("Todas", "All") },
          { value: 'HIDDEN', label: tr("Ocultas", "Hidden") },
          { value: 'PUBLISHED', label: tr("Publicadas", "Published") },
        ]}
      />
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map((r) => (
            <li key={r.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Link href={`/negocios/${r.business.slug}`} className="font-semibold text-selva-900 hover:underline">{r.business.name}</Link>
                <Estrellas valor={r.rating} />
                <span className="text-xs text-pizarra">{r.author} · {formatDate(r.createdAt, tr.idioma)}</span>
                <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.status === 'PUBLISHED' ? 'bg-selva-50 text-selva-900' : 'bg-coral-100 text-coral-600'}`}>
                  {r.status === 'PUBLISHED' ? 'Publicada' : tr("Oculta", "Hidden")}
                </span>
              </div>
              <p className="mt-2 text-sm whitespace-pre-line">{r.comment}</p>
              {r.photos.length > 0 && (
                <div className="mt-2 flex gap-2">
                  {r.photos.map((p, i) => (
                    <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="relative block h-16 w-16 overflow-hidden rounded-lg">
                      <Foto src={p.url} alt={`Foto ${i + 1}`} sizes="64px" />
                    </a>
                  ))}
                </div>
              )}
              {r.moderationNote && <p className="mt-2 text-xs text-pizarra">{tr("Nota:", "Note:")} {r.moderationNote}</p>}
              <div className="mt-3 flex justify-end">
                {r.status === 'PUBLISHED' ? (
                  <ActionDialog label={tr("Ocultar", "Hide")} variant="danger" title={tr("Ocultar reseña", "Hide review")} description={tr("Deja de mostrarse y sale del promedio del negocio.", "It stops showing and is removed from the business average.")} endpoint={`/admin/business-reviews/${r.id}`} method="PATCH" fixed={{ status: 'HIDDEN' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Ocultar", "Hide")} />
                ) : (
                  <ActionDialog label={tr("Publicar", "Publish")} variant="primary" title={tr("Publicar reseña", "Publish review")} endpoint={`/admin/business-reviews/${r.id}`} method="PATCH" fixed={{ status: 'PUBLISHED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Publicar", "Publish")} />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={tr("No hay reseñas en este estado", "No reviews with this status")} />
      )}
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/negocios/resenas" params={{ status }} />
    </>
  );
}
