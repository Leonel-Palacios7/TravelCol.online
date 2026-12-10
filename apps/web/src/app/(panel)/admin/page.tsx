import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { AdminDashboard as AdminData, SupportDashboard as SupportData } from '@/lib/dashboard-types';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { SupportDashboard } from '@/components/dashboard/SupportDashboard';

/** Panel de control: la administración ve el negocio completo; soporte, su operación diaria. */
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ municipio?: string }> }) {
  const { municipio } = await searchParams;
  const user = await requireSession('/admin', ['ADMIN', 'SUPPORT']);
  if (user.role === 'ADMIN') return <AdminDashboard d={await apiGet<AdminData>('/dashboards/admin')} name={user.fullName} municipio={typeof municipio === 'string' ? municipio : undefined} />;
  return <SupportDashboard d={await apiGet<SupportData>('/dashboards/support')} name={user.fullName} />;
}
