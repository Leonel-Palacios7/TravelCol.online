import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import type { TravelerDashboard as Data } from '@/lib/dashboard-types';
import { TravelerDashboard } from '@/components/dashboard/TravelerDashboard';
import { ResendVerification } from '@/components/account/ResendVerification';
import { FormAlert } from '@/components/forms/Field';

export default async function CuentaPage({ searchParams }: { searchParams: Promise<{ acceso?: string; municipio?: string }> }) {
  const tr = await getTr();
  const sp = await searchParams;
  const user = await requireSession('/cuenta');
  const d = await apiGet<Data>('/dashboards/traveler');
  return (
    <>
      {sp.acceso === 'denegado' && <div className="mb-6"><FormAlert>{tr("No tienes permisos para ver esa sección.", "You don’t have permission to view that section.")}</FormAlert></div>}
      {!user.emailVerified && <ResendVerification />}
      <TravelerDashboard d={d} name={user.fullName} municipio={typeof sp.municipio === 'string' ? sp.municipio : undefined} />
      {user.role === 'TOURIST' && (
        <section className="mt-5 card flex flex-wrap items-center justify-between gap-4 bg-naranja-50 p-6 ring-1 ring-naranja-200">
          <div className="max-w-lg">
            <h2 className="font-semibold text-selva-950">{tr("¿Ofreces experiencias turísticas?", "Do you offer tourism experiences?")}</h2>
            <p className="text-sm text-tinta">{tr("Si eres guía, operador o prestador de servicios turísticos en Villeta, Sasaima o La Vega, solicita tu habilitación como anfitrión.", "If you are a guide, operator or tourism service provider in Villeta, Sasaima or La Vega, apply to become a host.")}</p>
          </div>
          <Link href="/cuenta/ser-proveedor" className="btn-miel">{user.hasPendingProviderApplication ? 'Ver mi solicitud' : tr("Solicitar habilitación", "Apply now")}</Link>
        </section>
      )}
    </>
  );
}
