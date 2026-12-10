import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { MyBusiness, MyPayouts } from '@/lib/types';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { CuentaCobroForm } from '@/components/cobros/CuentaCobroForm';
import { AvisoModo, HistorialPagos } from '@/components/cobros/HistorialPagos';

import { getT } from '@/lib/i18n/server';
/** Cuenta donde el negocio (hotel u hospedaje) recibe el dinero de sus reservas. */
export default async function CobrosNegocioPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getT();
  const { id } = await params;
  await requireSession(`/cuenta/negocios/${id}/cobros`);
  // En paralelo: la API ya verifica que el negocio sea del usuario.
  const [negocios, data] = await Promise.all([
    apiGet<MyBusiness[]>('/me/businesses'),
    apiGet<MyPayouts>(`/me/businesses/${id}/payout-account`).catch(() => null),
  ]);
  const b = negocios.find((n) => n.id === id);
  if (!b || !data) notFound();
  return (
    <>
      <PanelTitle title={t('Cobros · {p0}', { p0: b.name })} actions={<Link href="/cuenta/negocios" className="btn-ghost">{t('Volver a mis negocios')}</Link>}>
        {t('Cuando un huésped paga una reserva, te enviamos el total menos el costo de la pasarela de pagos (Wompi). TravelCol no cobra comisión por las reservas de hospedaje.')}
      </PanelTitle>
      <AvisoModo automatic={data.automatic} release={data.release} />
      <Section title={t('Tu cuenta de cobro')}>
        <CuentaCobroForm endpoint={`/me/businesses/${id}/payout-account`} actual={data.account} />
      </Section>
      <Section title={t('Pagos recibidos')}>
        <HistorialPagos pagos={data.disbursements} conCosto />
      </Section>
    </>
  );
}
