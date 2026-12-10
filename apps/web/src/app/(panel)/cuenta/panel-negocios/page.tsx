import { Asistente, ConAsistente } from '@/components/dashboard/Asistente';
import { avisosNegocio } from '@/components/dashboard/avisos';
import type { Metadata } from 'next';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessDashboard as Data } from '@/lib/dashboard-types';
import { BusinessDashboard } from '@/components/dashboard/BusinessDashboard';

export const metadata: Metadata = { title: 'Panel de mis negocios', robots: { index: false } };

export default async function PanelNegociosPage() {
  const user = await requireSession('/cuenta/panel-negocios');
  const d = await apiGet<Data>('/dashboards/business');
  return <ConAsistente asistente={<Asistente {...avisosNegocio(d)} />}><BusinessDashboard d={d} name={user.fullName} /></ConAsistente>;
}
