import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, LifeBuoy, Phone, ShieldCheck } from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { LugaresCercanos } from '@/components/seguridad/LugaresCercanos';
import { DESTINOS } from '@/lib/destinos';
import { CONSEJOS_SEGURIDAD, FUENTES_LINEAS, LINEAS_EMERGENCIA } from '@/lib/pueblo-seguro';
import { migasJsonLd } from '@/lib/seo';
import { cn } from '@/lib/cn';

interface Destination { slug: string; name: string; department: string }
type Params = { params: Promise<{ slug: string }> };

const load = (slug: string) => (/^[a-z0-9-]{2,80}$/.test(slug) ? apiGetOrNull<Destination>(`/destinations/${slug}`, { auth: false, revalidate: 300 }) : null);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return { title: 'Municipio no encontrado' };
  const titulo = `Pueblo Seguro: emergencias y ayuda en ${d.name}`;
  return {
    title: titulo,
    description: `Líneas de emergencia, hospitales, policía y bomberos de ${d.name} (${d.department}), con la ruta para llegar y consejos de seguridad para el viajero.`,
    alternates: { canonical: `/destinos/${d.slug}/seguro` },
    openGraph: { url: `/destinos/${d.slug}/seguro`, title: titulo },
  };
}

export default async function PuebloSeguroPage({ params }: Params) {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) notFound();
  const tr = await getTr();
  const centro = DESTINOS[d.slug]?.centro;
  return (
    <>
      <JsonLd
        data={migasJsonLd([
          { nombre: 'Destinos', ruta: '/destinos' },
          { nombre: d.name, ruta: `/destinos/${d.slug}` },
          { nombre: 'Pueblo Seguro', ruta: `/destinos/${d.slug}/seguro` },
        ])}
      />
      <PageHeader eyebrow={tr('Pueblo Seguro', 'Safe Town')} title={tr(`Emergencias y ayuda en ${d.name}`, `Emergencies and help in ${d.name}`)}>
        {tr('Ten a mano a quién llamar y dónde está la ayuda más cercana antes de salir de paseo.', 'Know who to call and where the nearest help is before you head out.')}
      </PageHeader>

      <div className="container-tc grid gap-8 py-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <section aria-labelledby="lineas">
            <h2 id="lineas" className="font-display text-xl text-selva-900">{tr('Líneas de emergencia', 'Emergency numbers')}</h2>
            <p className="mt-1 text-sm text-pizarra">{tr('Funcionan en todo Colombia. Toca un número para llamar.', 'They work across Colombia. Tap a number to call.')}</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="lineas-emergencia">
              {LINEAS_EMERGENCIA.map((l) => (
                <li key={l.numero} className={cn(l.principal && 'sm:col-span-2')}>
                  <a
                    href={`tel:${encodeURIComponent(l.marcar)}`}
                    className={cn(
                      'flex items-center gap-4 rounded-2xl p-4 ring-1 transition hover:-translate-y-0.5 hover:shadow-suave',
                      l.principal ? 'bg-coral-600 text-white ring-coral-600' : 'bg-white ring-selva-900/10',
                    )}
                  >
                    <span className={cn('font-display text-3xl font-bold tabular-nums', l.principal ? 'text-white' : 'text-coral-600')}>{l.numero}</span>
                    <span className="min-w-0">
                      <span className={cn('block font-semibold', l.principal ? 'text-white' : 'text-selva-900')}>{tr(...l.nombre)}</span>
                      <span className={cn('block text-sm', l.principal ? 'text-white/90' : 'text-pizarra')}>{tr(...l.cuando)}</span>
                    </span>
                    <Phone className={cn('ml-auto h-5 w-5 shrink-0', l.principal ? 'text-white' : 'text-coral-600')} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {centro ? (
            <LugaresCercanos municipio={d.slug} centro={centro} />
          ) : (
            <p className="rounded-2xl bg-crema p-4 text-sm text-tinta">{tr('Pronto tendremos el mapa de ayuda de este municipio. Mientras tanto, marca 123 en cualquier emergencia.', 'The help map for this town is coming soon. Meanwhile, dial 123 in any emergency.')}</p>
          )}
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold text-selva-900"><LifeBuoy className="h-5 w-5 text-naranja-600" aria-hidden />{tr('Consejos para tu paseo', 'Tips for your trip')}</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {CONSEJOS_SEGURIDAD.map((c) => (
                <li key={c.titulo[0]}>
                  <p className="font-semibold text-selva-900">{tr(...c.titulo)}</p>
                  <p className="text-pizarra">{tr(...c.texto)}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl bg-selva-50 p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold text-selva-900"><ShieldCheck className="h-4 w-4" aria-hidden />{tr('¿Algo salió mal con una reserva?', 'Something wrong with a booking?')}</p>
            <p className="mt-1 text-pizarra">{tr('Escríbenos y te respondemos con un número de radicado.', 'Write to us and we will reply with a case number.')}</p>
            <Link href="/contacto" className="mt-2 inline-block font-semibold text-anil-700 hover:underline">{tr('Ir a contacto →', 'Go to contact →')}</Link>
          </section>
          <section className="text-xs text-pizarra">
            <p className="font-semibold">{tr('Fuentes de las líneas', 'Sources for the numbers')}</p>
            <ul className="mt-1 space-y-1">
              {FUENTES_LINEAS.map((f) => (
                <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">{f.nombre}<ExternalLink className="h-3 w-3" aria-hidden /></a></li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
