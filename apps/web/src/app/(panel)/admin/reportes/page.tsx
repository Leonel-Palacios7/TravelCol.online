import { Download } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { formatCOP } from '@/lib/format';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';

interface Row { providerId: string; businessName: string; confirmed: number; cancelled: number; expired: number; revenueCop: number }

export default async function ReportesPage() {
  const tr = await getTr();
  const rows = await apiGet<Row[]>('/admin/reports/provider-performance');
  return (
    <>
      <PanelTitle title={tr("Reportes", "Reports")} actions={<a href="/api/v1/admin/reports/bookings.csv" className="btn-primary"><Download className="h-4 w-4" aria-hidden />{tr("Exportar reservas (CSV)", "Export bookings (CSV)")}</a>}>
        {tr("El CSV incluye reservas con montos, comisión y estado, codificado en UTF-8 para Excel.", "The CSV includes bookings with amounts, commission and status, UTF-8 encoded for Excel.")}
      </PanelTitle>
      <Section title={tr("Desempeño por proveedor", "Performance by provider")}>
        <TableCard>
          <thead><tr><th>{tr("Proveedor", "Provider")}</th><th>{tr("Confirmadas", "Confirmed")}</th><th>{tr("Canceladas", "Cancelled")}</th><th>{tr("Expiradas", "Expired")}</th><th className="text-right">{tr("Ventas", "Sales")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.providerId}><td>{r.businessName}</td><td>{r.confirmed}</td><td>{r.cancelled}</td><td>{r.expired}</td><td className="text-right font-mono">{formatCOP(r.revenueCop)}</td></tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="text-pizarra">{tr("Sin datos.", "No data.")}</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
