import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTr } from '@/lib/i18n/server';
import { ArrowLeft } from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import type { ConversationDetail } from '@/lib/types';
import { Conversacion } from '@/components/confianza/Conversacion';

export const metadata = { title: 'Conversación' };

export default async function ConversacionPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
  const { id } = await params;
  await requireSession(`/cuenta/mensajes/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await apiGetOrNull<ConversationDetail>(`/me/conversations/${encodeURIComponent(id)}`);
  if (!data) notFound();
  return (
    <>
      <Link href={data.role === 'negocio' ? '/cuenta/mensajes?como=negocio' : '/cuenta/mensajes'} className="mb-3 inline-flex items-center gap-1.5 text-sm text-naranja-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />{tr("Todos los mensajes", "All messages")}
      </Link>
      <Conversacion inicial={data} />
    </>
  );
}
