import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, MyBusiness, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BusinessForm } from '@/components/negocios/BusinessForm';

import { getT } from '@/lib/i18n/server';
export default async function EditarNegocioPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getT();
  await requireSession('/cuenta/negocios');
  const { id } = await params;
  const [mine, categories, destinations, plans] = await Promise.all([
    apiGet<MyBusiness[]>('/me/businesses'),
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }),
  ]);
  const business = mine.find((b) => b.id === id);
  if (!business) notFound();
  return (
    <>
      <PanelTitle title={t('Editar {p0}', { p0: business.name })} actions={<StatusBadge status={business.status} kind="business" />}>
        {t('Los cambios se reflejan en la ficha pública.')} <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">{t('Volver a mis negocios')}</Link>
      </PanelTitle>
      <BusinessForm categories={categories} destinations={destinations} plans={plans} business={business} />
    </>
  );
}
