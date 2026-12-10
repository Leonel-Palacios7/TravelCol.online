import { EVENT_CATEGORY_LABELS, type EventCategory } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { formatDateTime } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

import { getT, getIdioma } from '@/lib/i18n/server';
interface Row {
  id: string; slug: string; title: string; category: EventCategory; description: string; startsAt: string; endsAt: string | null; venue: string; address: string | null;
  priceInfo: string | null; organizerName: string; organizerEmail: string; organizerPhone: string | null; website: string | null; isFeatured: boolean; isDemo: boolean;
  status: string; moderationNote: string | null; createdAt: string; latitude: string | null; longitude: string | null; destination: { slug: string; name: string };
}

const ESTADOS = [
  { value: 'PENDING', label: 'Por revisar' },
  { value: 'PUBLISHED', label: 'Publicados' },
  { value: 'REJECTED', label: 'Rechazados' },
  { value: 'CANCELLED', label: 'Cancelados' },
];

export default async function AdminEventosPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const pedido = (await searchParams).status;
  const status = ESTADOS.some((e) => e.value === pedido) ? pedido! : 'PENDING';
  const rows = await apiGet<Row[]>(`/events/admin/list?status=${status}`);
  return (
    <>
      <PanelTitle title={t('Eventos')}>{t('Revisa cada propuesta antes de publicarla: que sea real, en un municipio de la plataforma y sin riesgos para los asistentes. Al aprobar puedes ubicarla en el mapa y marcarla como destacada (pauta).')}</PanelTitle>
      <StatusTabs basePath="/admin/eventos" current={status} options={ESTADOS} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((e) => (
            <article key={e.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-pizarra">{EVENT_CATEGORY_LABELS[e.category]} · {e.destination.name}{e.isDemo ? ' · DEMO' : ''}{e.isFeatured ? ' · Destacado' : ''}</p>
                  <p className="font-semibold text-selva-900">{t(e.title)}</p>
                  <p className="text-sm text-pizarra">{formatDateTime(e.startsAt, idioma)}{e.endsAt ? ` – ${formatDateTime(e.endsAt, idioma)}` : ''} · {e.venue}{e.address ? `, ${e.address}` : ''}</p>
                  <p className="text-sm text-pizarra">{e.organizerName} · {e.organizerEmail}{e.organizerPhone ? ` · ${e.organizerPhone}` : ''}{e.priceInfo ? ` · ${e.priceInfo}` : ''}</p>
                  {e.website && <a href={e.website} target="_blank" rel="noopener noreferrer" className="text-sm text-naranja-700 underline">{e.website}</a>}
                </div>
                <p className="text-xs text-pizarra">Recibido {formatDateTime(e.createdAt, idioma)}</p>
              </div>
              <p className="mt-3 text-sm whitespace-pre-line">{e.description}</p>
              {e.moderationNote && <p className="mt-3 rounded-xl bg-arena p-3 text-sm"><strong>Nota:</strong> {e.moderationNote}</p>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-selva-900/10 pt-4">
                {e.status !== 'PUBLISHED' && (
                  <ActionDialog
                    label={t('Publicar')}
                    variant="primary"
                    title={t('Publicar «{p0}»', { p0: e.title })}
                    description={t('Opcional: coordenadas del lugar (clic derecho en Google Maps → copiar coordenadas) para mostrarlo en el mapa.')}
                    endpoint={`/events/admin/${e.id}`}
                    method="PATCH"
                    fixed={{ status: 'PUBLISHED' }}
                    fields={[
                      { name: 'latitude', label: 'Latitud (opcional)', type: 'number' },
                      { name: 'longitude', label: 'Longitud (opcional)', type: 'number' },
                    ]}
                    submitLabel={t('Publicar')}
                  />
                )}
                {e.status === 'PUBLISHED' && (
                  <ActionDialog label={e.isFeatured ? t('Quitar destacado') : t('Marcar destacado')} title={e.isFeatured ? t('Quitar destacado') : t('Marcar como destacado')} description={t('Los destacados se resaltan en el calendario (pauta pagada por el organizador).')} endpoint={`/events/admin/${e.id}`} method="PATCH" fixed={{ status: 'PUBLISHED', isFeatured: !e.isFeatured }} submitLabel={t('Confirmar')} />
                )}
                {e.status === 'PENDING' && (
                  <ActionDialog label={t('Rechazar')} variant="danger" title={t('Rechazar «{p0}»', { p0: e.title })} description={t('El motivo se envía por correo al organizador.')} endpoint={`/events/admin/${e.id}`} method="PATCH" fixed={{ status: 'REJECTED' }} fields={[{ name: 'note', label: 'Motivo', type: 'textarea', required: true }]} submitLabel={t('Rechazar')} />
                )}
                {e.status === 'PUBLISHED' && (
                  <ActionDialog label={t('Cancelar evento')} variant="danger" title={t('Cancelar «{p0}»', { p0: e.title })} description={t('Deja de mostrarse en el calendario.')} endpoint={`/events/admin/${e.id}`} method="PATCH" fixed={{ status: 'CANCELLED' }} fields={[{ name: 'note', label: 'Nota interna (opcional)', type: 'textarea' }]} submitLabel={t('Cancelar evento')} />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={t('No hay eventos en este estado')} />
      )}
    </>
  );
}
