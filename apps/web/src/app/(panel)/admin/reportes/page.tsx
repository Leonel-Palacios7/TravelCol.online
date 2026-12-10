import { Download } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { formatCOP } from '@/lib/format';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';

import { getT } from '@/lib/i18n/server';
interface Row { providerId: string; businessName: string; confirmed: number; cancelled: number; expired: number; revenueCop: number }

export default async function ReportesPage() {
  const t = await getT();
  const rows = await apiGet<Row[]>('/admin/reports/provider-performance');
  return (
    <>
      <PanelTitle title={t('Reportes')} actions={<a href="/api/v1/admin/reports/bookings.csv" className="btn-primary"><Download className="h-4 w-4" aria-hidden />Exportar reservas (CSV)</a>}>
        {t('El CSV incluye reservas con montos, comisión y estado, codificado en UTF-8 para Excel.')}
      </PanelTitle>
      <Section title={t('Desempeño por proveedor')}>
        <TableCard>
          <thead><tr><th>{t('Proveedor')}</th><th>{t('Confirmadas')}</th><th>{t('Canceladas')}</th><th>{t('Expiradas')}</th><th className="text-right">{t('Ventas')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.providerId}><td>{r.businessName}</td><td>{r.confirmed}</td><td>{r.cancelled}</td><td>{r.expired}</td><td className="text-right font-mono">{formatCOP(r.revenueCop)}</td></tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="text-pizarra">Sin datos.</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
