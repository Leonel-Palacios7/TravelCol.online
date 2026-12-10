import type { Metadata } from 'next';
import { requireSession } from '@/lib/session';
import { PagosModulo, type PagosFiltros } from '@/components/dashboard/PagosModulo';

export const metadata: Metadata = { title: 'Pagos', robots: { index: false } };

export default async function ProveedorPagosPage({ searchParams }: { searchParams: Promise<PagosFiltros> }) {
  await requireSession('/proveedor/pagos', ['PROVIDER']);
  const sp = await searchParams;
  return (
    <PagosModulo
      basePath="/proveedor/pagos"
      sp={{ ...sp, vista: 'ventas' }}
      titulo="Pagos"
      descripcion="Las ventas de tus experiencias y sus reembolsos, por municipio, estado y fechas. Tus liquidaciones están en Finanzas y Cobros."
      tipos={['EXPERIENCIA', 'REEMBOLSO']}
    />
  );
}
