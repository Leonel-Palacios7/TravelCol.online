import { HeartHandshake } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';

/** «Con el apoyo de…»: patrocinadores vigentes de la guía de un municipio (convenio de patrocinio). */
export async function ApoyoMunicipio({ destino, className }: { destino: string; className?: string }) {
  const tr = await getTr();
  const lista = await apiGet<Array<{ sponsorName: string | null; sponsorUrl: string | null }>>(`/convenios/patrocinio/${encodeURIComponent(destino)}`, { auth: false, revalidate: 300 }).catch(() => []);
  const visibles = lista.filter((p): p is { sponsorName: string; sponsorUrl: string | null } => !!p.sponsorName);
  if (!visibles.length) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-pizarra ${className ?? ''}`} data-testid="apoyo-municipio">
      <HeartHandshake className="h-4 w-4 text-naranja-600" aria-hidden />
      {tr('Con el apoyo de', 'With the support of')}
      {visibles.map((p, i) => (
        <span key={p.sponsorName} className="font-semibold text-selva-900">
          {p.sponsorUrl ? <a href={p.sponsorUrl} target="_blank" rel="noopener noreferrer sponsored" className="hover:underline">{p.sponsorName}</a> : p.sponsorName}
          {i < visibles.length - 1 ? ',' : ''}
        </span>
      ))}
    </p>
  );
}
