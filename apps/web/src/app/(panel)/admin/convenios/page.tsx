import type { Metadata } from 'next';
import Link from 'next/link';
import { AGREEMENT_KIND_LABELS, AGREEMENT_KINDS, todayInBogota, addDays } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatCOP } from '@/lib/format';
import { SITE } from '@/lib/seo';
import type { ConvenioRow, DestinationRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';

export const metadata: Metadata = { title: 'Convenios con alcaldías', robots: { index: false } };

export default async function AdminConveniosPage() {
  const tr = await getTr();
  await requireSession('/admin/convenios', ['ADMIN']);
  const [rows, destinos] = await Promise.all([
    apiGet<ConvenioRow[]>('/admin/convenios'),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => [] as DestinationRow[]),
  ]);
  const hoy = todayInBogota();
  return (
    <>
      <PanelTitle
        title={tr('Convenios con alcaldías', 'Town hall agreements')}
        actions={
          <ActionDialog label={tr('Registrar convenio', 'Add agreement')} variant="primary" title={tr('Registrar convenio', 'Add agreement')} endpoint="/admin/convenios"
            description={tr('La licencia genera un enlace privado de informe para la alcaldía. El patrocinio muestra «Con el apoyo de…» en la guía del municipio mientras esté vigente.', 'A license creates a private report link for the town hall. A sponsorship shows “With the support of…” on the town guide while active.')}
            fields={[
              { name: 'kind', label: tr('Tipo', 'Type'), type: 'select', required: true, options: AGREEMENT_KINDS.map((k) => ({ value: k, label: tr(AGREEMENT_KIND_LABELS[k]) })) },
              { name: 'destination', label: tr('Municipio', 'Town'), type: 'select', required: true, options: destinos.map((d) => ({ value: d.slug, label: d.name })) },
              { name: 'entityName', label: tr('Entidad o empresa que contrata', 'Contracting entity or company'), required: true },
              { name: 'contactName', label: tr('Persona de contacto', 'Contact person') },
              { name: 'contactEmail', label: tr('Correo de contacto', 'Contact email') },
              { name: 'sponsorName', label: tr('Nombre del patrocinador (se muestra en la guía)', 'Sponsor name (shown on the guide)'), hint: tr('Obligatorio en el patrocinio.', 'Required for sponsorships.') },
              { name: 'sponsorUrl', label: tr('Enlace del patrocinador (https, opcional)', 'Sponsor link (https, optional)') },
              { name: 'startsAt', label: tr('Desde', 'From'), type: 'date', required: true, defaultValue: hoy },
              { name: 'endsAt', label: tr('Hasta', 'Until'), type: 'date', required: true, defaultValue: addDays(hoy, 364) },
              { name: 'valueCop', label: tr('Valor del contrato (COP, opcional)', 'Contract value (COP, optional)'), type: 'number' },
              { name: 'notes', label: tr('Notas internas', 'Internal notes'), type: 'textarea' },
            ]}
            submitLabel={tr('Registrar', 'Add')} />
        }
      >
        {tr('Licencias anuales y patrocinios por municipio. El informe de la licencia muestra solo cifras agregadas: visitas a las fichas, contactos por canal, negocios más vistos y eventos.', 'Annual licenses and sponsorships per town. The license report shows aggregated figures only: listing views, contacts by channel, most viewed businesses and events.')}
      </PanelTitle>
      {rows.length ? (
        <div className="space-y-3" data-testid="admin-convenios">
          {rows.map((c) => {
            const vigente = c.status === 'ACTIVE' && c.startsAt <= hoy && hoy <= c.endsAt;
            return (
              <article key={c.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="max-w-2xl space-y-1">
                  <p className="font-semibold text-selva-900">{tr(AGREEMENT_KIND_LABELS[c.kind])} · {c.destination.name} · {c.entityName}</p>
                  <p className="text-xs text-pizarra">{c.code} · {c.startsAt} → {c.endsAt}{c.valueCop != null ? ` · ${formatCOP(c.valueCop)}` : ''}{c.contactName ? ` · ${c.contactName}` : ''}{c.contactEmail ? ` (${c.contactEmail})` : ''}</p>
                  {c.sponsorName && <p className="text-sm">{tr('Se muestra:', 'Shown as:')} «{tr('Con el apoyo de', 'With the support of')} {c.sponsorName}»</p>}
                  {c.reportToken && (
                    <p className="text-sm">
                      {tr('Informe privado:', 'Private report:')}{' '}
                      <Link href={`/informe/${c.reportToken}`} className="break-all font-mono text-xs text-naranja-700 hover:underline" data-testid="enlace-informe">{`${SITE}/informe/${c.reportToken}`}</Link>
                    </p>
                  )}
                  {c.notes && <p className="whitespace-pre-line text-xs text-pizarra">{c.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.status === 'CANCELLED' ? 'bg-red-50 text-coral-600' : vigente ? 'bg-selva-100 text-selva-800' : 'bg-arena text-pizarra'}`} data-testid="estado-convenio">
                    {c.status === 'CANCELLED' ? tr('Cancelado', 'Cancelled') : vigente ? tr('Vigente', 'Active') : c.startsAt > hoy ? tr('Programado', 'Scheduled') : tr('Vencido', 'Expired')}
                  </span>
                  {c.status === 'ACTIVE' && (
                    <ActionDialog label={tr('Cancelar', 'Cancel')} variant="danger" title={tr('Cancelar convenio', 'Cancel agreement')} endpoint={`/admin/convenios/${c.id}/cancel`}
                      description={tr('Deja de mostrarse el patrocinio y el enlace del informe deja de funcionar.', 'The sponsorship stops showing and the report link stops working.')}
                      fields={[{ name: 'reason', label: tr('Motivo', 'Reason'), type: 'textarea', required: true }]}
                      submitLabel={tr('Cancelar convenio', 'Cancel agreement')} />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title={tr('Aún no hay convenios', 'No agreements yet')} action={<Link href="/para-alcaldias" className="btn-ghost">{tr('Ver la oferta para alcaldías', 'See the town hall offer')}</Link>} />
      )}
    </>
  );
}
