import { Asistente, ConAsistente } from '@/components/dashboard/Asistente';
import { avisosAdmin, avisosSoporte } from '@/components/dashboard/avisos';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { AdminDashboard as AdminData, SupportDashboard as SupportData } from '@/lib/dashboard-types';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { SupportDashboard } from '@/components/dashboard/SupportDashboard';

/** Panel de control: la administración ve el negocio completo; soporte, su operación diaria. */
export default async function AdminPage() {
  const user = await requireSession('/admin', ['ADMIN', 'SUPPORT']);
  if (user.role === 'ADMIN') {
    const d = await apiGet<AdminData>('/dashboards/admin');
    return <ConAsistente asistente={<Asistente {...avisosAdmin(d)} />}><AdminDashboard d={d} name={user.fullName} /></ConAsistente>;
  }
  const d = await apiGet<SupportData>('/dashboards/support');
  return <ConAsistente asistente={<Asistente {...avisosSoporte(d)} />}><SupportDashboard d={d} name={user.fullName} /></ConAsistente>;
}
