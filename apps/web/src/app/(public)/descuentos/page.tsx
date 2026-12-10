import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CalendarClock, Percent, ReceiptText, Scale, Store } from 'lucide-react';
import type { ServiceCardDto } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { abs, migasJsonLd } from '@/lib/seo';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { JsonLd } from '@/components/seo/JsonLd';
import { getT } from '@/lib/i18n/server';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Descuentos en experiencias en Villeta, Sasaima y La Vega',
  description:
    'Ofertas vigentes en caminatas, aventura, fincas, café y planes en familia en Cundinamarca. El descuento se aplica automáticamente al pagar con PSE, Nequi, Daviplata o tarjeta.',
  alternates: { canonical: '/descuentos' },
  openGraph: { title: 'Descuentos en experiencias | TravelCol.online', url: '/descuentos' },
};

const REGLAS = [
  { icon: Percent, titulo: 'Descuento real', texto: 'El precio tachado es el precio normal de la experiencia y el descuento lo define el anfitrión.' },
  { icon: ReceiptText, titulo: 'Se aplica solo', texto: 'Nuestro servidor calcula el precio con descuento; no necesitas cupones ni códigos.' },
  { icon: CalendarClock, titulo: 'Con fecha clara', texto: 'Si la oferta tiene fecha de cierre, la verás en la tarjeta. Cuenta la fecha en que reservas.' },
  { icon: Scale, titulo: 'Tus derechos intactos', texto: 'La oferta no cambia la política de cancelación ni tus derechos como consumidor (Ley 1480 de 2011).' },
];

export default async function DescuentosPage() {
  const t = await getT();
  const deals = await apiGet<ServiceCardDto[]>('/services/deals', { auth: false, revalidate: 60 }).catch(() => null);
  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Descuentos', ruta: '/descuentos' }]),
          ...(deals?.length
            ? [{
                '@context': 'https://schema.org',
                '@type': 'ItemList',
                name: 'Experiencias con descuento',
                itemListElement: deals.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/experiencias/${s.slug}`), name: s.title })),
              }]
            : []),
        ]}
      />
      <PageHeader eyebrow={t('Ofertas vigentes')} title={t('Descuentos para vivir la región')}>
        {t('Experiencias con anfitriones locales a mejor precio. El descuento se aplica automáticamente al reservar y pagar con Wompi.')}
      </PageHeader>

      <section className="container-tc py-12" aria-labelledby="ofertas">
        <h2 id="ofertas" className="sr-only">{t('Experiencias con descuento')}</h2>
        {deals === null ? (
          <EmptyState title={t('No pudimos cargar las ofertas')}>{t('Revisa tu conexión o inténtalo de nuevo en unos minutos.')}</EmptyState>
        ) : deals.length === 0 ? (
          <EmptyState title={t('Hoy no hay ofertas activas')}>{t('Vuelve pronto: los anfitriones publican descuentos para temporadas y fines de semana.')}</EmptyState>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {deals.map((s, i) => (
              <div key={s.id} className="reveal" style={{ '--reveal-delay': `${(i % 3) * 100}ms` } as React.CSSProperties}>
                <ServiceCard service={s} prioridad={i < 3} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-arena py-14" aria-labelledby="reglas">
        <div className="container-tc">
          <h2 id="reglas" className="reveal text-center text-2xl font-bold text-selva-900 sm:text-3xl">{t('Ofertas con reglas claras')}</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {REGLAS.map((r, i) => (
              <li key={r.titulo} className="reveal card p-6" style={{ '--reveal-delay': `${i * 90}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-naranja-100 text-naranja-700"><r.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-semibold text-selva-900">{t(r.titulo)}</h3>
                <p className="mt-1 text-sm text-pizarra">{t(r.texto)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-tc py-14">
        <div className="reveal grid gap-6 rounded-xl2 bg-gradient-to-br from-selva-900 to-selva-800 p-8 text-white md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="script text-3xl text-miel-300">{t('¿Eres anfitrión?')}</p>
            <h2 className="text-2xl font-bold">{t('Publica un descuento y llena tus cupos de temporada baja')}</h2>
            <p className="mt-2 flex items-start gap-2 text-sm text-white/80">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />
              {t('Desde tu panel eliges el porcentaje (5 a 70 %) y la fecha de cierre. La comisión se calcula sobre el precio con descuento.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/proveedor/servicios" className="btn-miel">{t('Ir a mis experiencias')}</Link>
            <Link href="/proveedores" className="btn border border-white/40 text-white hover:bg-white/10"><Store className="h-4 w-4" aria-hidden />{t('Ser anfitrión')}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
