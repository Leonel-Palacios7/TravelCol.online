import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, MyBusiness, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BusinessForm } from '@/components/negocios/BusinessForm';
import { GestorFotos } from '@/components/negocios/GestorFotos';
import { GestorLogo } from '@/components/negocios/GestorLogo';
import { CuentaDePagos } from '@/components/pagos/CuentaDePagos';
import { VerificarDominio } from '@/components/negocios/VerificarDominio';
import { EstadisticasNegocio } from '@/components/negocios/EstadisticasNegocio';
import { InvitarNegocios } from '@/components/negocios/InvitarNegocios';
import { SITE } from '@/lib/seo';

export default async function EditarNegocioPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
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
  const planActual = plans.find((p) => p.id === business.plan.id);
  return (
    <>
      <PanelTitle title={`Editar ${business.name}`} actions={<StatusBadge status={business.status} kind="business" />}>
        {tr("Los cambios se reflejan en la ficha pública.", "Changes show on the public page.")} <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">{tr("Volver a mis negocios", "Back to my businesses")}</Link>
      </PanelTitle>
      {business.isOnline && business.domain && (
        <div className="mb-6"><VerificarDominio businessId={business.id} /></div>
      )}
      <div className="mb-6">
        <EstadisticasNegocio businessId={business.id} enabled={!!planActual?.statsEnabled} />
      </div>
      {business.referralCode && business.referrals && (
        <div className="mb-6">
          <InvitarNegocios nombre={business.name} codigo={business.referralCode} sitio={SITE} invitados={business.referrals.invited} premiados={business.referrals.rewarded}
            max={business.referrals.max} meses={business.referrals.months} creditoPendiente={business.referralCreditMonths ?? 0} />
        </div>
      )}
      <div className="mb-6">
        <Link href={`/cuenta/negocios/${business.id}/qr`} className="btn-ghost" data-testid="ir-qr">{tr("QR para imprimir y pegar en tu local", "QR code to print and stick in your shop")}</Link>
      </div>
      <div className="mb-6">
        <GestorLogo businessId={business.id} nombre={business.name} />
      </div>
      <div className="mb-6">
        <GestorFotos base={`/me/businesses/${business.id}/media`} max={planActual?.maxPhotos ?? 12} titulo={tr("Fotos de tu negocio", "Your business photos")}
          ayuda={business.category.supportsLodging ? 'Fachada, piscina, zonas comunes y desayuno. Las fotos de cada habitación se suben en Hospedaje.' : tr("Fachada, interior, productos o servicios que ofreces. La primera es la portada.", "Facade, interior, products or services you offer. The first one is the cover.")} />
      </div>
      <BusinessForm categories={categories} destinations={destinations} plans={plans} business={business} />
      <div className="mt-6">
        <CuentaDePagos base={`/me/businesses/${business.id}/payout-account`} quien={business.name} />
      </div>
    </>
  );
}
