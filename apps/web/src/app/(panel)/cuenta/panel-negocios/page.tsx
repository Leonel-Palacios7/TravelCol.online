import type { Metadata } from 'next';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { BusinessDashboard as Data } from '@/lib/dashboard-types';
import { BusinessDashboard } from '@/components/dashboard/BusinessDashboard';

export const metadata: Metadata = { title: 'Panel de mis negocios', robots: { index: false } };

export default async function PanelNegociosPage({ searchParams }: { searchParams: Promise<{ municipio?: string }> }) {
  const { municipio } = await searchParams;
  const user = await requireSession('/cuenta/panel-negocios');
  const d = await apiGet<Data>('/dashboards/business');
  return <BusinessDashboard d={d} name={user.fullName} municipio={typeof municipio === 'string' ? municipio : undefined} />;
}
