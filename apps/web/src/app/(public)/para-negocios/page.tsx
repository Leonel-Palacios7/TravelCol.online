import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, Check, CreditCard, Eye, PauseCircle, Store } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, PlanRow } from '@/lib/types';
import { formatCOP } from '@/lib/format';
import { FOTOS } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Publica tu negocio: planes para comercios locales',
  description:
    'Tiendas de barrio, droguerías, hoteles, licoreras, panaderías y supermercados de Villeta, Sasaima y La Vega: publica tu negocio con una mensualidad fija y llega a los viajeros. Paga con PSE, Nequi, Daviplata o tarjeta.',
  alternates: { canonical: '/para-negocios' },
};

const PASOS = [
  { icon: Store, titulo: 'Registra tu negocio', texto: 'Crea tu cuenta, llena la ficha con dirección, teléfono y horario, y elige tu plan.' },
  { icon: Eye, titulo: 'Lo revisamos', texto: 'Verificamos que el negocio exista y que la información sea clara antes de publicarlo.' },
  { icon: CreditCard, titulo: 'Paga la primera cuota', texto: 'Con el enlace de pago de Wompi (PSE, Nequi, Daviplata o tarjeta) o en efectivo con la administración.' },
  { icon: CalendarClock, titulo: 'Queda publicado', texto: 'Tu negocio aparece en el directorio y en Google. Cada mes recibes la cuota con 7 días de aviso.' },
];

export default async function ParaNegociosPage() {
  const [plans, categories] = await Promise.all([
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Para negocios', ruta: '/para-negocios' }]),
          ...(plans.length
            ? [{
                '@context': 'https://schema.org',
                '@type': 'Service',
                name: 'Publicación de negocios en el directorio de TravelCol.online',
                provider: { '@id': `${abs('/')}#organizacion` },
                areaServed: ['Villeta', 'Sasaima', 'La Vega'].map((n) => ({ '@type': 'City', name: n })),
                offers: plans.map((p) => ({ '@type': 'Offer', name: `Plan ${p.name}`, price: p.priceCop, priceCurrency: 'COP', description: p.description })),
              }]
            : []),
        ]}
      />
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Foto foto={FOTOS.tiendaBarrio} alt="" sizes="100vw" prioridad className="animate-acercamiento" />
          <div className="absolute inset-0 bg-gradient-to-r from-selva-950/85 via-selva-950/55 to-selva-950/10" aria-hidden />
        </div>
        <div className="entrada container-tc py-20 text-white sm:py-28">
          <p className="script text-3xl text-naranja-300">Para negocios</p>
          <h1 className="mt-1 max-w-2xl text-4xl font-bold sm:text-5xl">Que cada viajero que llega encuentre tu negocio</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            Quien visita Villeta, Sasaima o La Vega necesita una droguería, pan caliente, un lugar donde dormir o la tienda de la esquina. Publica tu negocio por una mensualidad fija, sin comisiones por venta.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cuenta/negocios/nuevo" className="btn-primary">Registrar mi negocio</Link>
            <a href="#planes" className="btn border border-white/40 text-white hover:bg-white/10">Ver planes</a>
          </div>
        </div>
      </section>

      <section className="container-tc py-14">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">Cualquier negocio, cualquier categoría</h2>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {categories.map((c, i) => (
            <li key={c.slug} className="reveal" data-reveal="zoom" style={{ '--reveal-delay': `${i * 50}ms` } as React.CSSProperties}>
              <span className="chip"><BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" />{c.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-arena py-16">
        <div className="container-tc">
          <h2 className="reveal text-center text-3xl font-bold text-selva-900">Así funciona</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="reveal card p-6" style={{ '--reveal-delay': `${i * 90}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-naranja-100 text-naranja-700"><p.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-semibold text-selva-900">{i + 1}. {p.titulo}</h3>
                <p className="mt-1 text-sm text-pizarra">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="planes" className="container-tc scroll-mt-24 py-16">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">Planes mensuales</h2>
        <p className="reveal mx-auto mt-2 max-w-xl text-center text-pizarra">Precios en pesos colombianos por mes. Puedes cambiar de plan y el cambio aplica desde la siguiente cuota.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((p, i) => (
            <article
              key={p.id}
              className={cn('reveal relative flex flex-col rounded-xl2 bg-white p-7 shadow-tarjeta ring-1 ring-selva-900/5 transition duration-500 hover:-translate-y-1.5 hover:shadow-suave', p.isFeatured && 'ring-2 ring-naranja-500')}
              style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
            >
              {p.isFeatured && <span className="absolute -top-3 left-7 rounded-full bg-naranja-500 px-3 py-0.5 text-xs font-semibold text-tinta">Más elegido</span>}
              <h3 className="text-xl font-bold text-selva-900">{p.name}</h3>
              <p className="mt-1 text-sm text-pizarra">{p.description}</p>
              <p className="mt-5"><span className="text-3xl font-bold text-selva-900">{formatCOP(p.priceCop)}</span><span className="text-sm text-pizarra"> / mes</span></p>
              <ul className="mt-5 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{f}</li>
                ))}
              </ul>
              <div className="mt-auto pt-6">
                <Link href={`/cuenta/negocios/nuevo?plan=${p.slug}`} className={cn('w-full', p.isFeatured ? 'btn-primary' : 'btn-ghost')}>Elegir {p.name}</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container-tc pb-16">
        <div className="reveal grid gap-6 rounded-xl2 bg-gradient-to-br from-anil-100 via-naranja-50 to-miel-100 p-8 md:grid-cols-[auto_1fr]">
          <PauseCircle className="h-10 w-10 text-anil-700" aria-hidden />
          <div>
            <h2 className="text-xl font-bold text-selva-900">Reglas claras de pago</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-tinta/90">
              <li>La cuota se genera cada mes y te avisamos 7 días antes del vencimiento.</li>
              <li>Pagas en línea con Wompi (PSE, Nequi, Daviplata, tarjeta) o en efectivo con la administración.</li>
              <li>Si la cuota no se paga, tienes <strong>5 días de gracia</strong>. Después, el negocio se desactiva del directorio.</li>
              <li>Al ponerte al día, el negocio se reactiva automáticamente. No pierdes tu ficha ni tu información.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
