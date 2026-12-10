import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { DestinationRow } from '@/lib/types';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProviderApplicationForm } from '@/components/account/ProviderApplicationForm';

interface ApplicationRow { id: string; businessName: string; status: string; reviewNotes: string | null; createdAt: string; reviewedAt: string | null }

export default async function SerProveedorPage() {
  const tr = await getTr();
  const user = await requireSession('/cuenta/ser-proveedor');
  if (user.role === 'PROVIDER') redirect('/proveedor');
  const [apps, destinations] = await Promise.all([
    apiGet<ApplicationRow[]>('/provider-applications/me'),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
  ]);
  const pending = apps.some((a) => a.status === 'PENDING');
  return (
    <>
      <PanelTitle title={tr("Solicitud para ser proveedor", "Provider application")}>
        {tr("Revisamos cada solicitud manualmente: identidad, RNT y documentos. Mientras está en revisión no puedes publicar experiencias.", "We review every application by hand: identity, RNT and documents. While it is under review you can’t publish experiences.")}{' '}
        <Link href="/proveedores" className="text-tierra-600 hover:underline">{tr("¿Cómo funciona?", "How does it work?")}</Link>
      </PanelTitle>
      {!user.emailVerified && <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">{tr("Debes verificar tu correo antes de enviar la solicitud.", "You must verify your email before sending the application.")}</p>}
      {apps.length > 0 && (
        <Section title={tr("Tus solicitudes", "Your applications")}>
          <ul className="space-y-2">
            {apps.map((a) => (
              <li key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{a.businessName}</p>
                  <p className="text-xs text-pizarra">{tr("Enviada el", "Sent on")} {formatDate(a.createdAt, tr.idioma)}{a.reviewedAt ? ` · revisada el ${formatDate(a.reviewedAt, tr.idioma)}` : ''}</p>
                  {a.reviewNotes && <p className="mt-1 text-sm text-pizarra">{tr("Nota del equipo:", "Team note:")} {a.reviewNotes}</p>}
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {!pending && (
        <Section title={apps.length ? 'Enviar una nueva solicitud' : tr("Datos de tu empresa", "Your company details")}>
          <ProviderApplicationForm destinations={destinations.map((d) => ({ slug: d.slug, name: `${d.name}, ${d.department}` }))} />
        </Section>
      )}
    </>
  );
}
