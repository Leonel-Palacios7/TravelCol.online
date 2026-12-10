import { apiGet } from '@/lib/api-server';
import { formatDate } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row { id: string; rating: number; comment: string; status: string; moderationNote: string | null; createdAt: string; service: { title: string }; user: { fullName: string } }

export default async function ResenasPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const tr = await getTr();
  const status = (await searchParams).status;
  const rows = await apiGet<Row[]>(`/admin/reviews${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  return (
    <>
      <PanelTitle title={tr("Reseñas", "Reviews")}>{tr("Solo turistas con reserva completada pueden reseñar. Oculta únicamente contenido que incumpla las normas (datos personales, ofensas, spam), nunca opiniones negativas legítimas.", "Only travelers with a completed booking can review. Hide only content that breaks the rules (personal data, insults, spam), never legitimate negative opinions.")}</PanelTitle>
      <StatusTabs basePath="/admin/resenas" current={status} options={[{ label: tr("Todas", "All") }, { value: 'PUBLISHED', label: tr("Publicadas", "Published") }, { value: 'HIDDEN', label: tr("Ocultas", "Hidden") }]} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((r) => (
            <article key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-2xl">
                <p className="text-miel-500" aria-label={tr(`${r.rating} de 5`, `${r.rating} out of 5`)}>{'★'.repeat(r.rating)}<span className="text-arena">{'★'.repeat(5 - r.rating)}</span></p>
                <p className="text-sm">{r.comment}</p>
                <p className="mt-1 text-xs text-pizarra">{r.user.fullName} · {r.service.title} · {formatDate(r.createdAt, tr.idioma)}</p>
                {r.moderationNote && <p className="text-xs text-pizarra">{tr("Moderación:", "Moderation:")} {r.moderationNote}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={r.status} />
                {r.status === 'PUBLISHED' ? (
                  <ActionDialog label={tr("Ocultar", "Hide")} variant="danger" title={tr("Ocultar reseña", "Hide review")} endpoint={`/admin/reviews/${r.id}`} method="PATCH" fixed={{ status: 'HIDDEN' }} fields={[{ name: 'reason', label: tr("Norma incumplida", "Rule broken"), type: 'textarea', required: true }]} submitLabel={tr("Ocultar", "Hide")} />
                ) : (
                  <ActionDialog label={tr("Publicar", "Publish")} variant="primary" title={tr("Volver a publicar", "Publish again")} endpoint={`/admin/reviews/${r.id}`} method="PATCH" fixed={{ status: 'PUBLISHED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Publicar", "Publish")} />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("No hay reseñas", "No reviews")} />
      )}
    </>
  );
}
