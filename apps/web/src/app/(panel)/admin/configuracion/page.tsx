import { apiGet } from '@/lib/api-server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { ActionDialog } from '@/components/panel/ActionDialog';

import { getT } from '@/lib/i18n/server';
export default async function ConfiguracionPage() {
  const t = await getT();
  const s = await apiGet<{ commissionBps: number }>('/admin/settings');
  const pct = (s.commissionBps / 100).toLocaleString('es-CO', { maximumFractionDigits: 2 });
  return (
    <>
      <PanelTitle title={t('Configuración')}>{t('Parámetros comerciales de la plataforma.')}</PanelTitle>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold text-pizarra uppercase">{t('Comisión de la plataforma')}</p>
          <p className="text-4xl font-bold text-selva-900">{pct} %</p>
          <p className="mt-1 max-w-md text-sm text-pizarra">{t('Se descuenta del valor de cada venta del proveedor. Cada reserva guarda la comisión vigente al momento de crearse; un cambio solo aplica a reservas nuevas.')}</p>
        </div>
        <ActionDialog
          label={t('Cambiar comisión')}
          variant="primary"
          small={false}
          title={t('Cambiar comisión')}
          description={t('Expresada en puntos básicos: 1200 = 12 %. Rango permitido: 0 a 5000 (50 %).')}
          endpoint="/admin/settings/commission"
          method="PUT"
          fields={[{ name: 'commissionBps', label: 'Comisión (puntos básicos)', type: 'number', required: true, defaultValue: String(s.commissionBps) }, { name: 'reason', label: 'Motivo del cambio', type: 'textarea', required: true }]}
          submitLabel={t('Guardar')}
        />
      </div>
    </>
  );
}
