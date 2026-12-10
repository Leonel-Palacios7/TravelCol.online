import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, FileText } from 'lucide-react';
import { VERIFICATION_DOC_LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { MyBusiness, MyVerification } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { SubirVerificacion } from '@/components/confianza/SubirVerificacion';

import { getT, getIdioma } from '@/lib/i18n/server';
const ESTADO: Record<string, { t: string; c: string }> = {
  PENDING: { t: 'En revisión', c: 'bg-miel-100 text-tinta' },
  VERIFIED: { t: 'Aprobado', c: 'bg-selva-50 text-selva-900' },
  REJECTED: { t: 'Rechazado', c: 'bg-coral-100 text-coral-600' },
};

/** El dueño acredita su negocio con RUT, Cámara de Comercio o RNT para obtener el sello «Verificado». */
export default async function VerificacionPage({ params }: { params: Promise<{ id: string }> }) {
  const idioma = await getIdioma();
  const t = await getT();
  const { id } = await params;
  await requireSession(`/cuenta/negocios/${id}/verificacion`);
  // En paralelo: la API ya verifica que el negocio sea del usuario.
  const [negocios, v] = await Promise.all([
    apiGet<MyBusiness[]>('/me/businesses'),
    apiGet<MyVerification>(`/me/businesses/${id}/verification`).catch(() => null),
  ]);
  const b = negocios.find((n) => n.id === id);
  if (!b || !v) notFound();
  const pendiente = v.docs.some((d) => d.status === 'PENDING');

  return (
    <>
      <PanelTitle title={t('Verificación · {p0}', { p0: b.name })} actions={<Link href="/cuenta/negocios" className="btn-ghost">{t('Volver a mis negocios')}</Link>}>
        {t('Los negocios verificados muestran un sello en su ficha y aparecen con el filtro «Solo verificados». Los documentos son privados: solo los ve el equipo de TravelCol para revisarlos.')}
      </PanelTitle>

      {v.verified ? (
        <p className="mb-6 flex items-center gap-2 rounded-xl2 bg-anil-100 p-4 font-semibold text-anil-700" data-testid="estado-verificacion">
          <BadgeCheck className="h-5 w-5" aria-hidden />{t('Tu negocio está verificado desde el')} {formatDate(v.verifiedAt!, idioma)}.
        </p>
      ) : pendiente ? (
        <p className="mb-6 rounded-xl2 bg-miel-100 p-4 text-sm" data-testid="estado-verificacion">{t('Recibimos tu documento. Lo revisamos en máximo 2 días hábiles y te avisamos en Notificaciones.')}</p>
      ) : null}

      {!v.verified && (
        <section className="card mb-8 p-5">
          <h2 className="text-lg font-semibold text-selva-900">{t('Sube un documento')}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-pizarra">
            <li><strong>RUT</strong> {t('a nombre del negocio o de su dueño (descárgalo de la página de la DIAN).')}</li>
            <li><strong>{t('Certificado de Cámara de Comercio')}</strong> {t('con menos de 90 días de expedido.')}</li>
            <li>Para hoteles y hospedajes: <strong>{t('Registro Nacional de Turismo (RNT)')}</strong> vigente.</li>
          </ul>
          <SubirVerificacion businessId={id} />
        </section>
      )}

      {v.docs.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-selva-900">Documentos enviados</h2>
          <ul className="divide-y divide-selva-900/5 rounded-xl2 bg-white shadow-tarjeta">
            {v.docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <FileText className="h-5 w-5 text-pizarra" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-selva-900">{VERIFICATION_DOC_LABELS[d.type]}</p>
                  <p className="truncate text-xs text-pizarra">{d.originalName} · {formatDate(d.createdAt, idioma)}</p>
                  {d.reviewNotes && <p className="mt-1 text-xs text-coral-600">Nota: {d.reviewNotes}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ESTADO[d.status]?.c ?? ''}`}>{ESTADO[d.status]?.t ?? d.status}</span>
                <a href={`/api/v1/me/businesses/${id}/verification/${d.id}/file`} className="text-xs text-naranja-700 underline">Descargar</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
