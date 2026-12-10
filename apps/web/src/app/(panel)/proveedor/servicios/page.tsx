import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDate } from '@/lib/format';
import { PanelTitle, TableCard } from '@/components/panel/PanelShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';

interface Row { id: string; slug: string; title: string; status: string; priceCop: number; rejectionReason: string | null; updatedAt: string; upcomingSlots: number }

export default async function ServiciosPage() {
  const tr = await getTr();
  const rows = await apiGet<Row[]>('/provider/services');
  return (
    <>
      <PanelTitle title={tr("Experiencias", "Experiences")} actions={<Link href="/proveedor/servicios/nueva" className="btn-miel"><Plus className="h-4 w-4" aria-hidden />{tr("Nueva experiencia", "New experience")}</Link>}>
        {tr("Crea borradores, agrega fotos y fechas, y envíalos a revisión. El equipo de TravelCol publica después de verificar.", "Create drafts, add photos and dates, and send them for review. The TravelCol team publishes after checking.")}
      </PanelTitle>
      {rows.length ? (
        <TableCard>
          <thead><tr><th>{tr("Experiencia", "Experience")}</th><th>{tr("Estado", "Status")}</th><th>{tr("Precio", "Price")}</th><th>{tr("Fechas futuras", "Future dates")}</th><th>{tr("Actualizada", "Updated")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/proveedor/servicios/${r.id}`} className="font-semibold text-selva-900 hover:underline">{r.title}</Link>
                  {r.rejectionReason && <p className="text-xs text-coral-600">{tr("Motivo de rechazo:", "Rejection reason:")} {r.rejectionReason}</p>}
                </td>
                <td><StatusBadge status={r.status} /></td>
                <td>{formatCOP(r.priceCop)}</td>
                <td>{r.upcomingSlots}</td>
                <td>{formatDate(r.updatedAt, tr.idioma)}</td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      ) : (
        <EmptyState title={tr("Aún no tienes experiencias", "You don’t have experiences yet")} action={<Link href="/proveedor/servicios/nueva" className="btn-primary">{tr("Crear la primera", "Create the first one")}</Link>} />
      )}
    </>
  );
}
