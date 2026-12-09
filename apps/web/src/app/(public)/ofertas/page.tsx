import type { Metadata } from 'next';
import Link from 'next/link';
import { BedDouble, Compass, Info, Tag } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { DestinationRow, OffersResponse } from '@/lib/types';
import { abs, migasJsonLd } from '@/lib/seo';
import { cn } from '@/lib/cn';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { JsonLd } from '@/components/seo/JsonLd';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { TarjetaOfertaHospedaje } from '@/components/ofertas/TarjetaOfertaHospedaje';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Ofertas y descuentos en Villeta, Sasaima y La Vega',
  description:
    'Descuentos vigentes en experiencias y hospedajes de Villeta, Sasaima y La Vega (Cundinamarca). Precio antes y después, fecha de fin de cada oferta y pago seguro con Wompi.',
  alternates: { canonical: '/ofertas' },
  openGraph: { title: 'Ofertas de TravelCol', description: 'Descuentos reales en experiencias y hospedajes a 1 y 2 horas de Bogotá.', url: '/ofertas' },
};

type Tipo = 'experiencias' | 'hospedaje' | undefined;
type SP = Promise<{ tipo?: string; destino?: string }>;

const TIPOS: Array<{ valor: Tipo; texto: string; icon: typeof Tag }> = [
  { valor: undefined, texto: 'Todas', icon: Tag },
  { valor: 'experiencias', texto: 'Experiencias', icon: Compass },
  { valor: 'hospedaje', texto: 'Hospedaje', icon: BedDouble },
];

export default async function OfertasPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tipo: Tipo = sp.tipo === 'experiencias' || sp.tipo === 'hospedaje' ? sp.tipo : undefined;
  const destino = sp.destino && /^[a-z0-9-]{1,80}$/.test(sp.destino) ? sp.destino : undefined;
  const qs = new URLSearchParams({ ...(tipo ? { tipo } : {}), ...(destino ? { destination: destino } : {}) }).toString();
  const [ofertas, destinos] = await Promise.all([
    apiGet<OffersResponse>(`/offers${qs ? `?${qs}` : ''}`, { auth: false, revalidate: 60 }).catch(() => null),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  const href = (t: Tipo, d = destino) => {
    const p = new URLSearchParams({ ...(t ? { tipo: t } : {}), ...(d ? { destino: d } : {}) }).toString();
    return `/ofertas${p ? `?${p}` : ''}`;
  };
  const total = (ofertas?.experiences.length ?? 0) + (ofertas?.lodging.length ?? 0);
  const mayor = Math.max(0, ...(ofertas?.experiences.map((e) => e.promo?.percent ?? 0) ?? []), ...(ofertas?.lodging.map((l) => l.promo.percent) ?? []));
  const chip = 'chip';

  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Ofertas', ruta: '/ofertas' }]),
          {
            '@context': 'https://schema.org',
            '@type': 'OfferCatalog',
            name: 'Ofertas de TravelCol',
            url: abs('/ofertas'),
            itemListElement: [
              ...(ofertas?.experiences ?? []).map((e) => ({
                '@type': 'Offer', name: e.title, price: e.priceCop, priceCurrency: 'COP', url: abs(`/experiencias/${e.slug}`),
                priceValidUntil: e.promo?.endsAt.slice(0, 10),
              })),
              ...(ofertas?.lodging ?? []).map((l) => ({
                '@type': 'Offer', name: `${l.business.name} · ${l.room.name}`, price: l.promo.priceFromCop, priceCurrency: 'COP',
                url: abs(`/negocios/${l.business.slug}`), priceValidUntil: l.promo.endsAt.slice(0, 10),
              })),
            ],
          },
        ]}
      />
      <PageHeader eyebrow="Precios especiales" title="Ofertas para tu próximo plan">
        Descuentos reales que ponen los anfitriones y hoteles: ves el precio antes y después, y la fecha en que termina cada oferta. El precio con descuento es el que pagas.
        {mayor > 0 && <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-coral-600 shadow-sm"><Tag className="h-4 w-4" aria-hidden />Hasta {mayor} % de descuento</span>}
      </PageHeader>

      <section className="container-tc py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Tipo de oferta" className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <Link key={t.texto} href={href(t.valor)} aria-current={tipo === t.valor ? 'page' : undefined} className={cn(chip, tipo === t.valor && 'border-naranja-500 bg-naranja-100')}>
                <t.icon className="h-4 w-4 text-naranja-600" aria-hidden />{t.texto}
              </Link>
            ))}
          </nav>
          <nav aria-label="Municipio" className="flex flex-wrap gap-2">
            <Link href={href(tipo, undefined)} aria-current={!destino ? 'page' : undefined} className={cn(chip, !destino && 'border-naranja-500 bg-naranja-100')}>Todos los municipios</Link>
            {destinos.map((d) => (
              <Link key={d.slug} href={href(tipo, d.slug)} aria-current={destino === d.slug ? 'page' : undefined} className={cn(chip, destino === d.slug && 'border-naranja-500 bg-naranja-100')}>{d.name}</Link>
            ))}
          </nav>
        </div>

        {!ofertas ? (
          <div className="mt-10"><EmptyState title="No pudimos cargar las ofertas">Inténtalo de nuevo en unos minutos.</EmptyState></div>
        ) : total === 0 ? (
          <div className="mt-10">
            <EmptyState title="No hay ofertas con estos filtros" action={<Link href="/experiencias" className="btn-miel">Ver todas las experiencias</Link>}>
              Los anfitriones y hoteles publican ofertas cada semana. Vuelve pronto o cambia de municipio.
            </EmptyState>
          </div>
        ) : (
          <>
            {ofertas.experiences.length > 0 && (
              <section className="mt-10" aria-labelledby="of-exp">
                <h2 id="of-exp" className="text-2xl font-bold text-selva-900">Experiencias en oferta</h2>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {ofertas.experiences.map((s, i) => (
                    <div key={s.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 100}ms` } as React.CSSProperties}><ServiceCard service={s} prioridad={i < 3} /></div>
                  ))}
                </div>
              </section>
            )}
            {ofertas.lodging.length > 0 && (
              <section className="mt-14" aria-labelledby="of-hos">
                <h2 id="of-hos" className="text-2xl font-bold text-selva-900">Hospedajes en oferta</h2>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {ofertas.lodging.map((o, i) => (
                    <div key={o.room.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 100}ms` } as React.CSSProperties}><TarjetaOfertaHospedaje oferta={o} /></div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <aside className="mt-14 flex gap-3 rounded-2xl bg-anil-100 p-5 text-sm text-tinta">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-anil-700" aria-hidden />
          <p>
            Cada oferta muestra su fecha de fin y aplica a las reservas hechas antes de esa fecha (art. 33, Ley 1480 de 2011). Las reservas ya pagadas conservan su precio.
            ¿Tienes un hotel o una experiencia? Crea tu oferta desde tu panel. <Link href="/legal/medios-de-pago" className="font-semibold text-anil-700 underline">Medios de pago y tus derechos</Link>.
          </p>
        </aside>
      </section>
    </>
  );
}
