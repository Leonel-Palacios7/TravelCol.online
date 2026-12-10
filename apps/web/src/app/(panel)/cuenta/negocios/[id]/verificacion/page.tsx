import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { par, type Par } from '@/lib/i18n/idioma';
import { BadgeCheck, FileText } from 'lucide-react';
import { VERIFICATION_DOC_LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { MyBusiness, MyVerification } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { SubirVerificacion } from '@/components/confianza/SubirVerificacion';

const ESTADO: Record<string, { t: Par; c: string }> = {
  PENDING: { t: par("En revisión", "In review"), c: 'bg-miel-100 text-tinta' },
  VERIFIED: { t: par('Aprobado', 'Approved'), c: 'bg-selva-50 text-selva-900' },
  REJECTED: { t: par('Rechazado', 'Rejected'), c: 'bg-coral-100 text-coral-600' },
};

/** El dueño acredita su negocio con RUT, Cámara de Comercio o RNT para obtener el sello «Verificado». */
export default async function VerificacionPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
  const { id } = await params;
  await requireSession(`/cuenta/negocios/${id}/verificacion`);
  const negocios = await apiGet<MyBusiness[]>('/me/businesses');
  const b = negocios.find((n) => n.id === id);
  if (!b) notFound();
  const v = await apiGet<MyVerification>(`/me/businesses/${id}/verification`);
  const pendiente = v.docs.some((d) => d.status === 'PENDING');

  return (
    <>
      <PanelTitle title={`Verificación · ${b.name}`} actions={<Link href="/cuenta/negocios" className="btn-ghost">{tr("Volver a mis negocios", "Back to my businesses")}</Link>}>
        {tr("Los negocios verificados muestran un sello en su ficha y aparecen con el filtro «Solo verificados». Los documentos son privados: solo los ve el equipo de TravelCol para revisarlos.", "Verified businesses show a badge on their page and appear with the “Verified only” filter. Documents are private: only the TravelCol team sees them to review them.")}
      </PanelTitle>

      {v.verified ? (
        <p className="mb-6 flex items-center gap-2 rounded-xl2 bg-anil-100 p-4 font-semibold text-anil-700" data-testid="estado-verificacion">
          <BadgeCheck className="h-5 w-5" aria-hidden />{tr("Tu negocio está verificado desde el", "Your business has been verified since")} {formatDate(v.verifiedAt!, tr.idioma)}.
        </p>
      ) : pendiente ? (
        <p className="mb-6 rounded-xl2 bg-miel-100 p-4 text-sm" data-testid="estado-verificacion">{tr("Recibimos tu documento. Lo revisamos en máximo 2 días hábiles y te avisamos en Notificaciones.", "We received your document. We review it within 2 business days and let you know in Notifications.")}</p>
      ) : null}

      {!v.verified && (
        <section className="card mb-8 p-5">
          <h2 className="text-lg font-semibold text-selva-900">{tr("Sube un documento", "Upload a document")}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-pizarra">
            <li><strong>RUT</strong> {tr("a nombre del negocio o de su dueño (descárgalo de la página de la DIAN).", "in the name of the business or its owner (download it from the DIAN website).")}</li>
            <li><strong>{tr("Certificado de Cámara de Comercio", "Chamber of Commerce certificate")}</strong> {tr("con menos de 90 días de expedido.", "issued less than 90 days ago.")}</li>
            <li>{tr("Para hoteles y hospedajes:", "For hotels and lodgings:")} <strong>{tr("Registro Nacional de Turismo (RNT)", "National Tourism Registry (RNT)")}</strong> {tr("vigente.", "valid.")}</li>
          </ul>
          <SubirVerificacion businessId={id} />
        </section>
      )}

      {v.docs.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-selva-900">{tr("Documentos enviados", "Documents sent")}</h2>
          <ul className="divide-y divide-selva-900/5 rounded-xl2 bg-white shadow-tarjeta">
            {v.docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <FileText className="h-5 w-5 text-pizarra" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-selva-900">{VERIFICATION_DOC_LABELS[d.type]}</p>
                  <p className="truncate text-xs text-pizarra">{d.originalName} · {formatDate(d.createdAt, tr.idioma)}</p>
                  {d.reviewNotes && <p className="mt-1 text-xs text-coral-600">{tr("Nota:", "Note:")} {d.reviewNotes}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ESTADO[d.status]?.c ?? ''}`}>{ESTADO[d.status] ? tr(ESTADO[d.status]!.t) : d.status}</span>
                <a href={`/api/v1/me/businesses/${id}/verification/${d.id}/file`} className="text-xs text-naranja-700 underline">{tr("Descargar", "Download")}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
