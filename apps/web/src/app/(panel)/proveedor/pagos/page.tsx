import { PanelTitle } from '@/components/panel/PanelShell';
import { ModuloPagos } from '@/components/panel/ModuloPagos';
import { getTr } from '@/lib/i18n/server';

export const metadata = { title: 'Cobros' };

export default async function ProveedorPagos({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const tr = await getTr();
  return (
    <>
      <PanelTitle title={tr('Cobros de tus experiencias', 'Payments for your experiences')}>
        {tr('Cada pago de tus viajeros, por municipio y estado. Las transferencias a tu cuenta están en Liquidaciones.', 'Every payment from your travelers, by town and status. Transfers to your account are under Payouts.')}
      </PanelTitle>
      <ModuloPagos vista="proveedor" base="/proveedor/pagos" sp={await searchParams} tipos={['EXPERIENCIA']} />
    </>
  );
}
