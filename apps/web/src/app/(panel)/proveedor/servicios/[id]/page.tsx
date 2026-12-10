import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { apiGet, apiGetOrNull } from '@/lib/api-server';
import type { CategoryRow, DestinationRow } from '@/lib/types';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FormAlert } from '@/components/forms/Field';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { ServiceForm, type ServiceFormValues } from '@/components/provider/ServiceForm';
import { MediaManager } from '@/components/provider/MediaManager';
import { AvailabilityManager } from '@/components/provider/AvailabilityManager';
import { EditorOferta } from '@/components/ofertas/EditorOferta';

type Detail = ServiceFormValues & {
  id: string; slug: string; status: string; rejectionReason: string | null; media: Array<{ id: string; url: string; alt: string }>;
  priceCop: number; promo: { percent: number; endsAt: string; active: boolean } | null;
};

export default async function EditarServicio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nuevo?: string }> }) {
  const tr = await getTr();
  const { id } = await params;
  const sp = await searchParams;
  const s = await apiGetOrNull<Detail>(`/provider/services/${id}`);
  if (!s) notFound();
  const [slots, categories, destinations] = await Promise.all([
    apiGet<Array<{ id: string; startsAt: string; capacity: number; reserved: number; status: string }>>(`/provider/services/${id}/availability`),
    apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
  ]);
  const editable = s.status !== 'ARCHIVED';
  return (
    <>
      <Link href="/proveedor/servicios" className="text-sm text-tierra-600 hover:underline">{tr("← Experiencias", "← Experiences")}</Link>
      <PanelTitle
        title={s.title}
        actions={
          <>
            <StatusBadge status={s.status} className="self-center text-sm" />
            {s.status === 'PUBLISHED' && <Link href={`/experiencias/${s.slug}`} className="btn-ghost">{tr("Ver publicada", "View published")}</Link>}
            {(s.status === 'DRAFT' || s.status === 'REJECTED') && (
              <ActionDialog label={tr("Enviar a revisión", "Send for review")} variant="sol" small={false} title={tr("Enviar a revisión", "Send for review")} description={tr("El equipo de TravelCol revisará la información, las fotos y tu RNT antes de publicar.", "The TravelCol team will review the information, photos and your RNT before publishing.")} endpoint={`/provider/services/${id}/submit-for-review`} submitLabel={tr("Enviar", "Send")} />
            )}
            {editable && (
              <ActionDialog label={tr("Archivar", "Archive")} variant="danger" small={false} title={tr("Archivar experiencia", "Archive experience")} description={tr("Dejará de mostrarse y no admitirá nuevas reservas. Las reservas existentes se mantienen.", "It will stop showing and won’t accept new bookings. Existing bookings remain.")} endpoint={`/provider/services/${id}/archive`} submitLabel={tr("Archivar", "Archive")} />
            )}
          </>
        }
      >
        {s.status === 'IN_REVIEW' ? 'En revisión: puedes seguir editando; los cambios se revisarán antes de publicarse.' : tr("Edita la información, las fotos y las fechas disponibles.", "Edit the information, photos and available dates.")}
      </PanelTitle>
      {sp.nuevo && <div className="mb-4"><FormAlert kind="success">{tr("Borrador creado. Ahora agrega fotos y fechas.", "Draft created. Now add photos and dates.")}</FormAlert></div>}
      {s.rejectionReason && <div className="mb-4"><FormAlert>{tr("Motivo del último rechazo:", "Last rejection reason:")} {s.rejectionReason}</FormAlert></div>}
      {editable && (
        <Section title={tr("Oferta", "Offer")}>
          <EditorOferta endpoint={`/provider/services/${id}/promo`} precioCop={Number(s.priceCop)} actual={s.promo} />
          {s.status !== 'PUBLISHED' && <p className="mt-2 text-xs text-pizarra">{tr("La oferta se verá cuando la experiencia esté publicada.", "The offer will show once the experience is published.")}</p>}
        </Section>
      )}
      <Section title={tr("Fotografías", "Photos")}><MediaManager serviceId={id} media={s.media} editable={editable} /></Section>
      <Section title={tr("Fechas y cupos", "Dates and spots")}><AvailabilityManager serviceId={id} slots={slots} editable={editable} /></Section>
      <Section title={tr("Información", "Information")}>
        {editable ? <ServiceForm serviceId={id} initial={s} categories={categories} destinations={destinations} /> : <p className="text-sm text-pizarra">{tr("La experiencia está archivada.", "The experience is archived.")}</p>}
      </Section>
    </>
  );
}
