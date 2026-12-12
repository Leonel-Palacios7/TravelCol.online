import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import type { BusinessCategoryRow, DestinationRow, PlanRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { BusinessForm } from '@/components/negocios/BusinessForm';

export default async function NuevoNegocioPage({ searchParams }: { searchParams: Promise<{ plan?: string; meses?: string; enLinea?: string; ref?: string }> }) {
  const tr = await getTr();
  const { plan, meses, enLinea, ref } = await searchParams;
  // Si llega por el enlace de un negocio amigo, se conserva el código al pasar por el inicio de sesión.
  const referido = /^[A-Za-z0-9]{6,10}$/.test(ref ?? '') ? ref!.toUpperCase() : undefined;
  const user = await requireSession(`/cuenta/negocios/nuevo${referido ? `?ref=${referido}` : ''}`);
  const plazo = Number(meses);
  const [categories, destinations, plans] = await Promise.all([
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }),
  ]);
  return (
    <>
      <PanelTitle title={tr("Registrar un negocio", "Register a business")}>
        {tr("Revisamos cada ficha antes de publicarla. Cuando la aprobemos, te llegará la primera cuota para pagar con Wompi.", "We review every listing before publishing it. Once approved, you’ll receive the first invoice to pay with Wompi.")}{' '}
        <Link href="/cuenta/negocios" className="text-naranja-700 hover:underline">{tr("Volver a mis negocios", "Back to my businesses")}</Link>
      </PanelTitle>
      {!user.emailVerified && <p className="mb-4 rounded-xl bg-miel-100 px-4 py-3 text-sm">{tr("Debes verificar tu correo antes de registrar un negocio.", "You must verify your email before registering a business.")}</p>}
      <BusinessForm categories={categories} destinations={destinations} plans={plans} initialPlanSlug={plan} initialMonths={Number.isInteger(plazo) && plazo >= 1 && plazo <= 48 ? plazo : 1} initialOnline={enLinea === '1'} initialReferral={referido} />
    </>
  );
}
