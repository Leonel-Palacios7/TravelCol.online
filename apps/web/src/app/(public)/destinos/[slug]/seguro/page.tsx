import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bike, Building2, ExternalLink, LifeBuoy, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { LugaresCercanos } from '@/components/seguridad/LugaresCercanos';
import { DESTINOS } from '@/lib/destinos';
import { CONSEJOS_SEGURIDAD, CONTACTOS_LOCALES, FUENTES_LINEAS, LINEAS_EMERGENCIA, TIPOS_CONTACTO_LOCAL } from '@/lib/pueblo-seguro';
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
  const locales = CONTACTOS_LOCALES[d.slug] ?? [];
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

          <section aria-labelledby="contactos-locales">
            <h2 id="contactos-locales" className="font-display text-xl text-selva-900">{tr(`Contactos de ${d.name}`, `${d.name} contacts`)}</h2>
            <p className="mt-1 text-sm text-pizarra">
              {tr('Números publicados por cada entidad. Donde aún no tenemos uno local verificado, te mostramos la línea nacional, que te comunica con la más cercana.', 'Numbers published by each agency. Where we do not yet have a verified local number, we show the national line, which connects you to the nearest office.')}
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="contactos-locales">
              {TIPOS_CONTACTO_LOCAL.map((t) => {
                const propios = locales.filter((c) => c.tipo === t.tipo);
                if (propios.length === 0) {
                  return (
                    <li key={t.tipo} className="flex items-center gap-3 rounded-2xl bg-crema/60 p-4 ring-1 ring-selva-900/5" data-testid={`contacto-${t.tipo}`}>
                      <Building2 className="h-5 w-5 shrink-0 text-selva-700" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-selva-900">{tr(...t.nombre)}</span>
                        <span className="block text-sm text-pizarra">
                          {t.nacional ? tr('Sin número local verificado todavía.', 'No verified local number yet.') : tr('Número local en verificación. Consulta la página oficial del municipio.', 'Local number being verified. Check the town’s official website.')}
                        </span>
                      </span>
                      {t.nacional && (
                        <a href={`tel:${encodeURIComponent(t.nacional.marcar)}`} className="shrink-0 rounded-full bg-white px-3 py-1.5 font-display font-bold tabular-nums text-coral-600 ring-1 ring-coral-600/30 hover:bg-coral-600/5">
                          {t.nacional.numero}
                        </a>
                      )}
                    </li>
                  );
                }
                return propios.map((c) => (
                  <li key={c.nombre[0]} className="rounded-2xl bg-white p-4 ring-1 ring-selva-900/10" data-testid={`contacto-${t.tipo}`}>
                    <p className="flex items-center gap-2 font-semibold text-selva-900"><Building2 className="h-5 w-5 shrink-0 text-naranja-600" aria-hidden />{tr(...c.nombre)}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {c.telefonos.map((tel) => (
                        <li key={tel.marcar}>
                          <a href={`tel:${tel.marcar}`} className="inline-flex items-center gap-1.5 rounded-full bg-coral-600 px-3 py-1.5 text-sm font-semibold tabular-nums text-white hover:bg-coral-600/90">
                            <Phone className="h-3.5 w-3.5" aria-hidden />{tel.numero}{tel.nota && <span className="font-normal text-white/90">· {tr(...tel.nota)}</span>}
                          </a>
                        </li>
                      ))}
                    </ul>
                    {c.direccion && <p className="mt-2 flex items-start gap-1.5 text-sm text-pizarra"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{c.direccion}</p>}
                    {c.fuente && <a href={c.fuente} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-pizarra hover:underline">{tr('Fuente oficial', 'Official source')}<ExternalLink className="h-3 w-3" aria-hidden /></a>}
                  </li>
                ));
              })}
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
          <section className="rounded-2xl bg-naranja-50/60 p-5 text-sm ring-1 ring-naranja-200" data-testid="enlace-mototaxi">
            <p className="flex items-center gap-2 font-semibold text-selva-900"><Bike className="h-4 w-4" aria-hidden />{tr('¿Necesitas moverte?', 'Need a ride?')}</p>
            <p className="mt-1 text-pizarra">{tr(`Taxi, mototaxi y motocarguero en ${d.name}: llámalos o escríbeles directo.`, `Taxis, moto taxis and cargo motorbikes in ${d.name}: call or message them directly.`)}</p>
            <Link href={`/mototaxi?municipio=${d.slug}`} className="mt-2 inline-block font-semibold text-anil-700 hover:underline">{tr('Ver taxis y mototaxis →', 'See taxis and moto taxis →')}</Link>
          </section>
          <section className="rounded-2xl bg-selva-50 p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold text-selva-900"><ShieldCheck className="h-4 w-4" aria-hidden />{tr('¿Algo salió mal con una reserva?', 'Something wrong with a booking?')}</p>
            <p className="mt-1 text-pizarra">{tr('Escríbenos y te respondemos con un número de radicado.', 'Write to us and we will reply with a case number.')}</p>
            <Link href="/contacto" className="mt-2 inline-block font-semibold text-anil-700 hover:underline">{tr('Ir a contacto →', 'Go to contact →')}</Link>
          </section>
          <section className="rounded-2xl bg-white p-5 text-sm ring-1 ring-selva-900/10" data-testid="enlace-qr-seguro">
            <p className="font-semibold text-selva-900">{tr('¿Tienes un taxi, un negocio o un puesto?', 'Do you have a taxi, a business or a stall?')}</p>
            <p className="mt-1 text-pizarra">{tr('Imprime el QR de esta página y pégalo donde pasan los viajeros: así tienen los números de emergencia a la mano.', 'Print this page’s QR code and stick it where travelers pass: they get the emergency numbers at hand.')}</p>
            <Link href={`/destinos/${d.slug}/seguro/imprimir`} className="mt-2 inline-block font-semibold text-anil-700 hover:underline">{tr('Imprimir el QR →', 'Print the QR code →')}</Link>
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
