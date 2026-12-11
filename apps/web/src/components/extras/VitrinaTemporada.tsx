import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import type { BusinessPublic } from '@/lib/types';
import { BusinessCard } from '@/components/negocios/BusinessCard';

/**
 * Vitrina de temporada. lugar=inicio | calendario: cupos comprados para esa vitrina (semanas de fiestas).
 * Con destino y sin lugar: negocios del municipio con impulso de temporada vigente.
 * Si no hay ninguno vigente, no se muestra nada.
 */
export async function VitrinaTemporada({ destino, lugar, titulo, className }: { destino?: string; lugar?: 'inicio' | 'calendario'; titulo?: string; className?: string }) {
  const tr = await getTr();
  const q = new URLSearchParams();
  if (destino) q.set('destination', destino);
  if (lugar) q.set('lugar', lugar);
  const negocios = await apiGet<BusinessPublic[]>(`/extras/vitrina${q.size ? `?${q}` : ''}`, { auth: false, revalidate: 60 }).catch(() => [] as BusinessPublic[]);
  if (!negocios.length) return null;
  return (
    <section aria-labelledby={`vitrina-${lugar ?? destino ?? 'todos'}`} className={className} data-testid="vitrina-temporada">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-naranja-100 px-3 py-1 text-xs font-semibold text-naranja-800"><Sparkles className="h-3.5 w-3.5" aria-hidden />{tr('Publicidad', 'Sponsored')}</p>
          <h2 id={`vitrina-${lugar ?? destino ?? 'todos'}`} className="mt-2 text-2xl font-bold text-selva-900">{titulo ?? tr('Vitrina de temporada', 'Seasonal showcase')}</h2>
        </div>
        <Link href="/para-negocios#extras" className="text-sm font-semibold text-naranja-700 hover:underline">{tr('Quiero aparecer aquí', 'I want to appear here')}</Link>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {negocios.map((b) => <BusinessCard key={b.id} business={b} />)}
      </div>
    </section>
  );
}
