import type { Metadata } from 'next';
import Link from 'next/link';
import { CalculadoraPlanes } from '@/components/planes/CalculadoraPlanes';
import { BadgePercent, BellRing, CalendarClock, Check, CreditCard, Crown, Eye, FileCheck2, Gem, Lock, PauseCircle, RefreshCcw, Sparkles, Store, Unlock, Wallet } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, PlanRow } from '@/lib/types';
import { formatCOP } from '@/lib/format';
import { FOTOS } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { cn } from '@/lib/cn';

import { getT } from '@/lib/i18n/server';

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

/** Garantías que la plataforma ya cumple (ver reglas de cuotas en docs/directorio-negocios.md). */
const GARANTIAS = [
  { icon: Unlock, titulo: 'Sin permanencia', texto: 'No firmas cláusulas de permanencia mínima. Cancelas cuando quieras, sin multas.' },
  { icon: BadgePercent, titulo: '0 % de comisión', texto: 'Pagas una cuota fija. Lo que vendes a tus clientes es 100 % tuyo.' },
  { icon: BellRing, titulo: 'Aviso antes de cobrar', texto: 'Te avisamos 7 días antes del vencimiento de cada cuota.' },
  { icon: PauseCircle, titulo: '5 días de gracia', texto: 'Si se te pasa el pago, tu ficha sigue publicada 5 días más.' },
  { icon: RefreshCcw, titulo: 'Reactivación inmediata', texto: 'Al ponerte al día tu negocio vuelve a aparecer solo, con su ficha y sus reseñas.' },
  { icon: Wallet, titulo: 'Paga como prefieras', texto: 'PSE, Nequi, Daviplata o tarjeta con Wompi, o en efectivo con la administración.' },
  { icon: FileCheck2, titulo: 'Soporte de cada pago', texto: 'Cada cuota queda registrada con su referencia y la ves en tu panel.' },
  { icon: Lock, titulo: 'Tus datos protegidos', texto: 'Tratamos tu información según la Ley 1581 de 2012 y no la vendemos a terceros.' },
];

export default async function ParaNegociosPage() {
  const t = await getT();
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
          <p className="script text-3xl text-naranja-300">{t('Para negocios')}</p>
          <h1 className="mt-1 max-w-2xl text-4xl font-bold sm:text-5xl">{t('Que cada viajero que llega encuentre tu negocio')}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            {t('Quien visita Villeta, Sasaima o La Vega necesita una droguería, pan caliente, un lugar donde dormir o la tienda de la esquina. Publica tu negocio por una mensualidad fija, sin comisiones por venta.')}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cuenta/negocios/nuevo" className="btn-primary">{t('Registrar mi negocio')}</Link>
            <a href="#planes" className="btn border border-white/40 text-white hover:bg-white/10">{t('Ver planes')}</a>
          </div>
        </div>
      </section>

      <section className="container-tc py-14">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">{t('Cualquier negocio, cualquier categoría')}</h2>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {categories.map((c, i) => (
            <li key={c.slug} className="reveal" data-reveal="zoom" style={{ '--reveal-delay': `${i * 50}ms` } as React.CSSProperties}>
              <span className="chip"><BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" />{t(c.name)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-arena py-16">
        <div className="container-tc">
          <h2 className="reveal text-center text-3xl font-bold text-selva-900">{t('Así funciona')}</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="reveal card p-6" style={{ '--reveal-delay': `${i * 90}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-naranja-100 text-naranja-700"><p.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-semibold text-selva-900">{i + 1}. {t(p.titulo)}</h3>
                <p className="mt-1 text-sm text-pizarra">{t(p.texto)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="planes" className="container-tc scroll-mt-24 py-16">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">{t('Planes mensuales')}</h2>
        <p className="reveal mx-auto mt-2 max-w-xl text-center text-pizarra">{t('Precios en pesos colombianos por mes. Paga por 1, 6, 12, 24, 36, 48 meses o los que quieras. Sin permanencia, y si es tu primer negocio te regalamos un mes.')}</p>
        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((p, i) => {
            const premium = p.slug === 'premium';
            const popular = p.isFeatured && !premium;
            const [base, ...extras] = p.features;
            return (
              <article
                key={p.id}
                className={cn(
                  'reveal relative flex flex-col rounded-xl2 p-7 transition duration-500 hover:-translate-y-1.5',
                  premium
                    ? 'plan-premium bg-gradient-to-br from-selva-950 via-selva-900 to-selva-800 text-white shadow-suave ring-2 ring-miel-400 lg:-my-4 lg:py-11'
                    : cn('bg-white shadow-tarjeta ring-1 ring-selva-900/5 hover:shadow-suave', popular && 'ring-2 ring-naranja-500'),
                )}
                style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
              >
                {popular && <span className="absolute -top-3 left-7 rounded-full bg-naranja-500 px-3 py-0.5 text-xs font-semibold text-tinta">{t('Más elegido')}</span>}
                {premium && (
                  <span className="absolute -top-3.5 left-7 inline-flex items-center gap-1 rounded-full bg-miel-400 px-3 py-1 text-xs font-bold text-selva-950 shadow-sm">
                    <Crown className="h-3.5 w-3.5" aria-hidden /> {t('Exclusivo')}
                  </span>
                )}
                <h3 className={cn('flex items-center gap-2 text-xl font-bold', premium ? 'text-white' : 'text-selva-900')}>
                  {premium && <Gem className="h-5 w-5 text-miel-300" aria-hidden />}
                  {t(p.name)}
                </h3>
                <p className={cn('mt-1 text-sm', premium ? 'text-white/75' : 'text-pizarra')}>{t(p.description)}</p>
                <p className="mt-5">
                  <span className={cn('text-3xl font-bold', premium ? 'text-miel-300' : 'text-selva-900')}>{formatCOP(p.priceCop)}</span>
                  <span className={cn('text-sm', premium ? 'text-white/70' : 'text-pizarra')}> {t('/ mes')}</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {base && (
                    <li className="flex gap-2 font-medium">
                      <Check className={cn('mt-0.5 h-4 w-4 shrink-0', premium ? 'text-miel-300' : 'text-selva-600')} aria-hidden />{t(base)}
                    </li>
                  )}
                  {extras.map((f) =>
                    premium ? (
                      <li key={f} className="flex gap-2 rounded-lg bg-white/8 px-2.5 py-1.5 ring-1 ring-miel-300/25">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />
                        <span><span className="sr-only">{t('Exclusivo:')} </span>{t(f)}</span>
                      </li>
                    ) : (
                      <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{t(f)}</li>
                    ),
                  )}
                </ul>
                <div className="mt-auto pt-7">
                  <Link
                    href={`/cuenta/negocios/nuevo?plan=${p.slug}`}
                    className={cn('w-full', premium ? 'btn-miel' : popular ? 'btn-primary' : 'btn-ghost')}
                  >
                    {premium ? t('Quiero el plan Premium') : t('Elegir {plan}', { plan: t(p.name) })}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <CalculadoraPlanes plans={plans.map((p) => ({ slug: p.slug, name: p.name, priceCop: p.priceCop }))} />
      </section>

      <section className="bg-arena py-16" aria-labelledby="garantias">
        <div className="container-tc">
          <p className="reveal eyebrow text-center">{t('Tu tranquilidad primero')}</p>
          <h2 id="garantias" className="reveal text-center text-3xl font-bold text-selva-900">{t('Garantías para todos los planes')}</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GARANTIAS.map((g, i) => (
              <li key={g.titulo} className="reveal card flex flex-col p-6" style={{ '--reveal-delay': `${(i % 4) * 80}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-selva-100 text-selva-700"><g.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-semibold text-selva-900">{t(g.titulo)}</h3>
                <p className="mt-1 text-sm text-pizarra">{t(g.texto)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-tc pb-16">
        <div className="reveal grid gap-6 rounded-xl2 bg-gradient-to-br from-anil-100 via-naranja-50 to-miel-100 p-8 md:grid-cols-[auto_1fr]">
          <PauseCircle className="h-10 w-10 text-anil-700" aria-hidden />
          <div>
            <h2 className="text-xl font-bold text-selva-900">{t('Reglas claras de pago')}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-tinta/90">
              <li>{t('La cuota se genera cada mes y te avisamos 7 días antes del vencimiento.')}</li>
              <li>{t('Pagas en línea con Wompi (PSE, Nequi, Daviplata, tarjeta) o en efectivo con la administración.')}</li>
              <li>{t('Si la cuota no se paga, tienes 5 días de gracia. Después, el negocio se desactiva del directorio.')}</li>
              <li>{t('Al ponerte al día, el negocio se reactiva automáticamente. No pierdes tu ficha ni tu información.')}</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
