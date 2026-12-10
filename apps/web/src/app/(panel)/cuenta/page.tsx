import { Asistente, ConAsistente } from '@/components/dashboard/Asistente';
import { avisosViajero } from '@/components/dashboard/avisos';
import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { TravelerDashboard as Data } from '@/lib/dashboard-types';
import { TravelerDashboard } from '@/components/dashboard/TravelerDashboard';
import { ResendVerification } from '@/components/account/ResendVerification';
import { FormAlert } from '@/components/forms/Field';

import { getT } from '@/lib/i18n/server';
export default async function CuentaPage({ searchParams }: { searchParams: Promise<{ acceso?: string }> }) {
  const t = await getT();
  const sp = await searchParams;
  const user = await requireSession('/cuenta');
  const d = await apiGet<Data>('/dashboards/traveler');
  return (
    <>
      {sp.acceso === 'denegado' && <div className="mb-6"><FormAlert>{t('No tienes permisos para ver esa sección.')}</FormAlert></div>}
      {!user.emailVerified && <ResendVerification />}
      <ConAsistente asistente={<Asistente {...avisosViajero(d)} />}><TravelerDashboard d={d} name={user.fullName} /></ConAsistente>
      {user.role === 'TOURIST' && (
        <section className="mt-5 card flex flex-wrap items-center justify-between gap-4 bg-naranja-50 p-6 ring-1 ring-naranja-200">
          <div className="max-w-lg">
            <h2 className="font-semibold text-selva-950">{t('¿Ofreces experiencias turísticas?')}</h2>
            <p className="text-sm text-tinta">{t('Si eres guía, operador o prestador de servicios turísticos en Villeta, Sasaima o La Vega, solicita tu habilitación como anfitrión.')}</p>
          </div>
          <Link href="/cuenta/ser-proveedor" className="btn-miel">{user.hasPendingProviderApplication ? t('Ver mi solicitud') : t('Solicitar habilitación')}</Link>
        </section>
      )}
    </>
  );
}
