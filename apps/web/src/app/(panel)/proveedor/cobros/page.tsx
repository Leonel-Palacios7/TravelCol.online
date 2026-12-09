import type { Metadata } from 'next';
import { apiGet } from '@/lib/api-server';
import type { MyPayouts } from '@/lib/types';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { CuentaCobroForm } from '@/components/cobros/CuentaCobroForm';
import { AvisoModo, HistorialPagos } from '@/components/cobros/HistorialPagos';

export const metadata: Metadata = { title: 'Cobros', robots: { index: false } };

/** Cuenta donde el proveedor recibe su dinero e historial de pagos de TravelCol. */
export default async function CobrosProveedorPage() {
  const [data, perfil] = await Promise.all([apiGet<MyPayouts>('/providers/me/payout-account'), apiGet<{ legalName: string }>('/providers/me')]);
  return (
    <>
      <PanelTitle title="Cobros">
        Cada vez que un cliente paga una de tus experiencias, te enviamos tu parte (el valor de la venta menos la comisión de TravelCol) a la cuenta que registres aquí.
      </PanelTitle>
      <AvisoModo automatic={data.automatic} release={data.release} />
      <Section title="Tu cuenta de cobro">
        {!data.account && data.disbursements.some((d) => d.status === 'WAITING_ACCOUNT') && (
          <p className="mb-4 rounded-xl bg-naranja-100 p-3 text-sm text-naranja-800">Tienes dinero por recibir: registra tu cuenta para que te lo enviemos.</p>
        )}
        <CuentaCobroForm endpoint="/providers/me/payout-account" actual={data.account} titularSugerido={perfil.legalName} />
      </Section>
      <Section title="Pagos recibidos">
        <HistorialPagos pagos={data.disbursements} />
      </Section>
    </>
  );
}
