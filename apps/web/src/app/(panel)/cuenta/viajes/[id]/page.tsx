import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiGetOrNull } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EditorViaje } from '@/components/viajes/EditorViaje';
import type { Trip } from '@/lib/viajes';

export const metadata: Metadata = { title: 'Mi plan de viaje', robots: { index: false } };

export default async function ViajePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tr = await getTr();
  await requireSession(`/cuenta/viajes/${id}`);
  const t = /^[0-9a-f-]{36}$/i.test(id) ? await apiGetOrNull<Trip>(`/me/trips/${id}`) : null;
  if (!t) notFound();
  return (
    <>
      <PanelTitle title={t.title} actions={<Link href="/cuenta/viajes" className="btn-ghost">{tr('Todos mis viajes', 'All my trips')}</Link>}>
        {tr('Organiza cada día. Los cambios se guardan al instante.', 'Plan each day. Changes are saved instantly.')}
      </PanelTitle>
      <EditorViaje inicial={t} />
    </>
  );
}
