import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, MyBusiness, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BusinessForm } from '@/components/negocios/BusinessForm';
import { GestorFotos } from '@/components/negocios/GestorFotos';
import { CuentaDePagos } from '@/components/pagos/CuentaDePagos';
import { VerificarDominio } from '@/components/negocios/VerificarDominio';

export default async function EditarNegocioPage({ params }: { params: Promise<{ id: string }> }) {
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
      <PanelTitle title={`Editar ${business.name}`} actions={<StatusBadge status={business.status} kind="business" />}>
        Los cambios se reflejan en la ficha pública. <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">Volver a mis negocios</Link>
      </PanelTitle>
      {business.isOnline && business.domain && (
        <div className="mb-6"><VerificarDominio businessId={business.id} /></div>
      )}
      <div className="mb-6">
        <GestorFotos base={`/me/businesses/${business.id}/media`} max={12} titulo="Fotos de tu negocio"
          ayuda={business.category.supportsLodging ? 'Fachada, piscina, zonas comunes y desayuno. Las fotos de cada habitación se suben en Hospedaje.' : 'Fachada, interior, productos o servicios que ofreces. La primera es la portada.'} />
      </div>
      <BusinessForm categories={categories} destinations={destinations} plans={plans} business={business} />
      <div className="mt-6">
        <CuentaDePagos base={`/me/businesses/${business.id}/payout-account`} quien={business.name} />
      </div>
    </>
  );
}
