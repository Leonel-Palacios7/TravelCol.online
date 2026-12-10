import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { ProviderDashboard as Data } from '@/lib/dashboard-types';
import { ProviderDashboard } from '@/components/dashboard/ProviderDashboard';

export default async function ProveedorPage({ searchParams }: { searchParams: Promise<{ municipio?: string }> }) {
  const { municipio } = await searchParams;
  const user = await requireSession('/proveedor', ['PROVIDER']);
  const d = await apiGet<Data>('/dashboards/provider');
  return <ProviderDashboard d={d} name={user.fullName} municipio={typeof municipio === 'string' ? municipio : undefined} />;
}
