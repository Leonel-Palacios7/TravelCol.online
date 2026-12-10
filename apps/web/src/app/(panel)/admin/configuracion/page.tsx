import { apiGet } from '@/lib/api-server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { ActionDialog } from '@/components/panel/ActionDialog';

export default async function ConfiguracionPage() {
  const tr = await getTr();
  const s = await apiGet<{ commissionBps: number }>('/admin/settings');
  const pct = (s.commissionBps / 100).toLocaleString('es-CO', { maximumFractionDigits: 2 });
  return (
    <>
      <PanelTitle title={tr("Configuración", "Settings")}>{tr("Parámetros comerciales de la plataforma.", "Platform commercial settings.")}</PanelTitle>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold text-pizarra uppercase">{tr("Comisión de la plataforma", "Platform commission")}</p>
          <p className="text-4xl font-bold text-selva-900">{pct} %</p>
          <p className="mt-1 max-w-md text-sm text-pizarra">{tr('Se descuenta del valor de cada venta del proveedor. Cada reserva guarda la comisión vigente al momento de crearse; un cambio solo aplica a reservas nuevas.', 'It is deducted from each provider sale. Each booking keeps the commission in force when it was created; a change only applies to new bookings.')}</p>
        </div>
        <ActionDialog
          label={tr("Cambiar comisión", "Change commission")}
          variant="primary"
          small={false}
          title={tr("Cambiar comisión", "Change commission")}
          description={tr("Expresada en puntos básicos: 1200 = 12 %. Rango permitido: 0 a 5000 (50 %).", "In basis points: 1200 = 12%. Allowed range: 0 to 5000 (50%).")}
          endpoint="/admin/settings/commission"
          method="PUT"
          fields={[{ name: 'commissionBps', label: tr("Comisión (puntos básicos)", "Commission (basis points)"), type: 'number', required: true, defaultValue: String(s.commissionBps) }, { name: 'reason', label: tr("Motivo del cambio", "Reason for the change"), type: 'textarea', required: true }]}
          submitLabel={tr("Guardar", "Save")}
        />
      </div>
    </>
  );
}
