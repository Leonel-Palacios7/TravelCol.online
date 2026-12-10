import type { Metadata } from 'next';
import { requireSession } from '@/lib/session';
import { PagosModulo, type PagosFiltros } from '@/components/dashboard/PagosModulo';

export const metadata: Metadata = { title: 'Pagos', robots: { index: false } };

export default async function CuentaPagosPage({ searchParams }: { searchParams: Promise<PagosFiltros> }) {
  await requireSession('/cuenta/pagos');
  const sp = await searchParams;
  return (
    <PagosModulo
      basePath="/cuenta/pagos"
      sp={sp}
      titulo="Pagos"
      descripcion="Todo tu dinero en un solo lugar: experiencias, hospedajes, cuotas de tus negocios y reembolsos, con filtros por municipio."
      tipos={sp.vista === 'ventas' ? ['HOSPEDAJE'] : ['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA', 'REEMBOLSO']}
      vistas={[{ label: 'Lo que pagué' }, { value: 'ventas', label: 'Ventas de mis hospedajes' }]}
    />
  );
}
