import { PanelTitle } from '@/components/panel/PanelShell';
import { ModuloPagos } from '@/components/panel/ModuloPagos';
import { getTr } from '@/lib/i18n/server';

export const metadata = { title: 'Cobros de mis negocios' };

export default async function CobrosNegocios({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const tr = await getTr();
  return (
    <>
      <PanelTitle title={tr('Cobros de mis negocios', 'My businesses’ income')}>
        {tr('Reservas de hospedaje que te pagaron y las cuotas de tus planes, por municipio.', 'Lodging bookings paid to you and your plan invoices, by town.')}
      </PanelTitle>
      <ModuloPagos vista="negocio" base="/cuenta/negocios/cobros" sp={await searchParams} tipos={['HOSPEDAJE', 'CUOTA']} />
    </>
  );
}
