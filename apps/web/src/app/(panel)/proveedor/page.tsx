import { Asistente, ConAsistente } from '@/components/dashboard/Asistente';
import { avisosProveedor } from '@/components/dashboard/avisos';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { ProviderDashboard as Data } from '@/lib/dashboard-types';
import { ProviderDashboard } from '@/components/dashboard/ProviderDashboard';

export default async function ProveedorPage() {
  const user = await requireSession('/proveedor', ['PROVIDER']);
  const d = await apiGet<Data>('/dashboards/provider');
  return <ConAsistente asistente={<Asistente {...avisosProveedor(d)} />}><ProviderDashboard d={d} name={user.fullName} /></ConAsistente>;
}
