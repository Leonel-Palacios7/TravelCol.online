import type { Metadata } from 'next';
import { requireSession } from '@/lib/session';
import { PagosModulo, type PagosFiltros } from '@/components/dashboard/PagosModulo';

export const metadata: Metadata = { title: 'Pagos', robots: { index: false } };

export default async function AdminMovimientosPage({ searchParams }: { searchParams: Promise<PagosFiltros> }) {
  await requireSession('/admin/movimientos', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  return (
    <PagosModulo
      basePath="/admin/movimientos"
      sp={sp}
      titulo="Pagos de la plataforma"
      descripcion="Todas las ventas y cobros en una sola lista: experiencias, hospedajes, cuotas de planes y reembolsos. Filtra por municipio, estado, tipo y fechas."
      tipos={['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA', 'REEMBOLSO']}
    />
  );
}
