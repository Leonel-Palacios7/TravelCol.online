import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { BusinessForm } from '@/components/negocios/BusinessForm';

import { getT } from '@/lib/i18n/server';
export default async function NuevoNegocioPage({ searchParams }: { searchParams: Promise<{ plan?: string; meses?: string; virtual?: string }> }) {
  const t = await getT();
  const user = await requireSession('/cuenta/negocios/nuevo');
  const { plan, meses, virtual } = await searchParams;
  const n = Math.trunc(Number(meses));
  const initialMonths = n >= 1 && n <= 60 ? n : 1;
  const [categories, destinations, plans] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }),
  ]);
  return (
    <>
      <PanelTitle title={t('Registrar un negocio')}>
        {t('Revisamos cada ficha antes de publicarla. Cuando la aprobemos, te llegará la primera cuota para pagar con Wompi.')}{' '}
        <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">{t('Volver a mis negocios')}</Link>
      </PanelTitle>
      {!user.emailVerified && <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">{t('Debes verificar tu correo antes de registrar un negocio.')}</p>}
      <BusinessForm categories={categories} destinations={destinations} plans={plans} initialPlanSlug={plan} initialMonths={initialMonths} initialOnline={virtual === '1'} />
    </>
  );
}
