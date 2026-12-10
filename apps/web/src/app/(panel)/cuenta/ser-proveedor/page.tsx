import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { DestinationRow } from '@/lib/types';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProviderApplicationForm } from '@/components/account/ProviderApplicationForm';

import { getT, getIdioma } from '@/lib/i18n/server';
interface ApplicationRow { id: string; businessName: string; status: string; reviewNotes: string | null; createdAt: string; reviewedAt: string | null }

export default async function SerProveedorPage() {
  const idioma = await getIdioma();
  const t = await getT();
  const user = await requireSession('/cuenta/ser-proveedor');
  if (user.role === 'PROVIDER') redirect('/proveedor');
  const [apps, destinations] = await Promise.all([
    apiGet<ApplicationRow[]>('/provider-applications/me'),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
  ]);
  const pending = apps.some((a) => a.status === 'PENDING');
  return (
    <>
      <PanelTitle title={t('Solicitud para ser proveedor')}>
        {t('Revisamos cada solicitud manualmente: identidad, RNT y documentos. Mientras está en revisión no puedes publicar experiencias.')}{' '}
        <Link href="/proveedores" className="text-tierra-600 hover:underline">{t('¿Cómo funciona?')}</Link>
      </PanelTitle>
      {!user.emailVerified && <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">{t('Debes verificar tu correo antes de enviar la solicitud.')}</p>}
      {apps.length > 0 && (
        <Section title={t('Tus solicitudes')}>
          <ul className="space-y-2">
            {apps.map((a) => (
              <li key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{a.businessName}</p>
                  <p className="text-xs text-pizarra">{t('Enviada el')} {formatDate(a.createdAt, idioma)}{a.reviewedAt ? ` · revisada el ${formatDate(a.reviewedAt, idioma)}` : ''}</p>
                  {a.reviewNotes && <p className="mt-1 text-sm text-pizarra">{t('Nota del equipo:')} {a.reviewNotes}</p>}
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {!pending && (
        <Section title={apps.length ? t('Enviar una nueva solicitud') : t('Datos de tu empresa')}>
          <ProviderApplicationForm destinations={destinations.map((d) => ({ slug: d.slug, name: `${d.name}, ${d.department}` }))} />
        </Section>
      )}
    </>
  );
}
