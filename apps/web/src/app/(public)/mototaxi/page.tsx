import type { Metadata } from 'next';
import Link from 'next/link';
import { Bike, CarTaxiFront, Package, ShieldCheck } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import type { BusinessPublic, DestinationRow, Paged } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';

const CATEGORIA_MOTOTAXI = 'mototaxis-y-motocarga';
const CATEGORIA_TAXI = 'taxis';

export const metadata: Metadata = {
  title: 'Taxi, mototaxi y motocarguero por municipio',
  description: 'Encuentra taxi, mototaxi o motocarguero en Villeta, Sasaima y La Vega: carreras al pueblo, a fincas, veredas y la terminal. Llama o escribe directo por WhatsApp.',
  alternates: { canonical: '/mototaxi' },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MototaxiPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tr = await getTr();
  const pedido = typeof sp.municipio === 'string' ? sp.municipio : '';
  const destinations = await apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }).catch(() => [] as DestinationRow[]);
  const municipio = destinations.find((d) => d.slug === pedido)?.slug ?? '';
  const buscar = (category: string) => {
    const params = new URLSearchParams({ category, pageSize: '24' });
    if (municipio) params.set('destination', municipio);
    return apiGet<Paged<BusinessPublic>>(`/businesses?${params}`, { auth: false, revalidate: 30 }).then((r) => r.items).catch(() => [] as BusinessPublic[]);
  };
  const [taxis, items] = await Promise.all([buscar(CATEGORIA_TAXI), buscar(CATEGORIA_MOTOTAXI)]);
  const nombre = destinations.find((d) => d.slug === municipio)?.name;
  const ventajas = [
    { icon: CarTaxiFront, t: tr('Taxi', 'Taxi'), d: tr('Carreras en el pueblo, a fincas, veredas y la terminal, o por horas para recorrer los sitios turísticos.', 'Rides in town, to farm stays, rural areas and the bus terminal, or by the hour to visit the sights.') },
    { icon: Bike, t: tr('Mototaxi', 'Moto taxi'), d: tr('Del centro a la finca, a la vereda o a la terminal. Pregunta la tarifa antes de subir.', 'From the town center to your farm stay, a rural area or the bus terminal. Ask the fare before getting on.') },
    { icon: Package, t: tr('Motocarguero', 'Cargo motorbike'), d: tr('Mercado, trasteos pequeños, encargos y domicilios dentro del municipio.', 'Groceries, small moves, errands and deliveries within the town.') },
    { icon: ShieldCheck, t: tr('Viaja seguro', 'Ride safely'), d: tr('Usa casco, pide ver el SOAT y la licencia, y comparte tu ruta con alguien de confianza.', 'Wear a helmet, ask to see the SOAT insurance and license, and share your route with someone you trust.') },
  ];
  return (
    <>
      <PageHeader eyebrow={tr('Moverte en el pueblo', 'Getting around town')} title={nombre ? tr(`Taxi, mototaxi y motocarguero en ${nombre}`, `Taxis, moto taxis and cargo motorbikes in ${nombre}`) : tr('Taxi, mototaxi y motocarguero', 'Taxis, moto taxis and cargo motorbikes')}>
        {tr('Personas de cada municipio que te llevan en taxi o en moto, o te cargan lo que necesites. Llámalas o escríbeles directo.', 'Local people who drive you by taxi or motorbike, or carry what you need. Call or message them directly.')}
      </PageHeader>
      <section className="container-tc py-10">
        <nav aria-label={tr('Municipios', 'Towns')} className="-mx-4 mt-[5px] mb-8 flex gap-2 overflow-x-auto px-4 pb-2" data-testid="mototaxi-municipios">
          <Link href="/mototaxi" className={cn('chip shrink-0', !municipio && 'chip-activo')} aria-current={!municipio ? 'page' : undefined}>{tr('Todos', 'All')}</Link>
          {destinations.map((d) => (
            <Link key={d.slug} href={`/mototaxi?municipio=${d.slug}`} className={cn('chip shrink-0', municipio === d.slug && 'chip-activo')} aria-current={municipio === d.slug ? 'page' : undefined}>{d.name}</Link>
          ))}
        </nav>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ventajas.map(({ icon: Icon, t, d }) => (
            <li key={t} className="card flex gap-3 p-5">
              <Icon className="h-6 w-6 shrink-0 text-naranja-600" aria-hidden />
              <span><span className="block font-semibold text-selva-900">{t}</span><span className="text-sm text-pizarra">{d}</span></span>
            </li>
          ))}
        </ul>
        <h2 id="taxis" className="mt-10 flex scroll-mt-24 items-center gap-2 text-2xl font-bold text-selva-900"><CarTaxiFront className="h-6 w-6 text-naranja-600" aria-hidden />{tr('Taxi', 'Taxi')}</h2>
        {taxis.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="lista-taxi">
            {taxis.map((b) => <BusinessCard key={b.id} business={b} />)}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState title={tr('Aún no hay taxis inscritos aquí', 'No taxis listed here yet')}>
              {tr('Si tienes taxi, inscríbete gratis en la categoría «Taxi» y te encuentran turistas y vecinos.', 'If you drive a taxi, sign up for free in the “Taxi” category so tourists and locals can find you.')}
            </EmptyState>
          </div>
        )}
        <h2 id="mototaxis" className="mt-12 flex scroll-mt-24 items-center gap-2 text-2xl font-bold text-selva-900"><Bike className="h-6 w-6 text-naranja-600" aria-hidden />{tr('Mototaxi y motocarguero', 'Moto taxis and cargo motorbikes')}</h2>
        {items.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="lista-mototaxi">
            {items.map((b) => <BusinessCard key={b.id} business={b} />)}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState title={tr('Aún no hay mototaxistas inscritos aquí', 'No moto taxi riders listed here yet')}>
              {tr('Si ofreces este servicio, inscríbete gratis y te encuentran turistas y vecinos.', 'If you offer this service, sign up for free so tourists and locals can find you.')}
            </EmptyState>
          </div>
        )}
        <div className="card mt-12 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-pizarra">
            <strong className="text-selva-900">{tr('¿Tienes taxi o haces mototaxi o motocarga?', 'Do you drive a taxi or offer moto taxi or cargo rides?')}</strong>{' '}
            {tr('Regístrate en la categoría «Taxi» o «Mototaxi y motocarguero» con el plan Gratis. Recuerda cumplir las normas de tránsito y de transporte de tu municipio.', 'Sign up in the “Taxi” or “Moto taxis and cargo motorbikes” category on the Free plan. Remember to follow your town’s traffic and transport rules.')}
          </p>
          <Link href="/cuenta/negocios/nuevo" className="btn-primary shrink-0">{tr('Inscribirme', 'Sign up')}</Link>
        </div>
      </section>
    </>
  );
}
