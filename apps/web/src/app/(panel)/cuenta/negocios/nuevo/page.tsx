import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { BusinessForm } from '@/components/negocios/BusinessForm';

export default async function NuevoNegocioPage({ searchParams }: { searchParams: Promise<{ plan?: string; meses?: string; enLinea?: string }> }) {
  const user = await requireSession('/cuenta/negocios/nuevo');
  const { plan, meses, enLinea } = await searchParams;
  const plazo = Number(meses);
  const [categories, destinations, plans] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }),
  ]);
  return (
    <>
      <PanelTitle title="Registrar un negocio">
        Revisamos cada ficha antes de publicarla. Cuando la aprobemos, te llegará la primera cuota para pagar con Wompi.{' '}
        <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">Volver a mis negocios</Link>
      </PanelTitle>
      {!user.emailVerified && <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">Debes verificar tu correo antes de registrar un negocio.</p>}
      <BusinessForm categories={categories} destinations={destinations} plans={plans} initialPlanSlug={plan} initialMonths={Number.isInteger(plazo) && plazo >= 1 && plazo <= 48 ? plazo : 1} initialOnline={enLinea === '1'} />
    </>
  );
}
