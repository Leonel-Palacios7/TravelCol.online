import type { Metadata } from 'next';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { par } from '@/lib/i18n/idioma';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import { PlazoPlanes } from '@/components/negocios/PlazoPlanes';
import { CalendarClock, Check, CreditCard, Crown, Eye, FileText, Gem, HandCoins, PauseCircle, RefreshCw, ShieldCheck, Store, Unlock } from 'lucide-react';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, PlanRow } from '@/lib/types';
import { formatCOP } from '@/lib/format';
import { FOTOS } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
import { cn } from '@/lib/cn';
import { LogosPago, MEDIOS_WOMPI } from '@/components/pagos/LogosPago';

export const metadata: Metadata = {
  title: 'Publica tu negocio: planes para comercios locales',
  description:
    'Tiendas de barrio, droguerías, hoteles, licoreras, panaderías y supermercados de Villeta, Sasaima y La Vega: publica tu negocio con una mensualidad fija y llega a los viajeros. Paga con PSE, Nequi, Daviplata o tarjeta.',
  alternates: { canonical: '/para-negocios' },
};

const PASOS = [
  { icon: Store, titulo: par('Registra tu negocio', 'Register your business'), texto: par('Crea tu cuenta, llena la ficha con dirección, teléfono y horario, y elige tu plan.', 'Create your account, fill in the listing with address, phone and hours, and choose your plan.') },
  { icon: Eye, titulo: par('Lo revisamos', 'We review it'), texto: par('Verificamos que el negocio exista y que la información sea clara antes de publicarlo.', 'We check that the business exists and that the information is clear before publishing it.') },
  { icon: CreditCard, titulo: par('Paga la primera cuota', 'Pay the first fee'), texto: par('Con el enlace de pago de Wompi (PSE, Nequi, Daviplata o tarjeta) o en efectivo con la administración.', 'With the Wompi payment link (PSE, Nequi, Daviplata or card) or in cash with the administration.') },
  { icon: CalendarClock, titulo: par('Queda publicado', 'You are live'), texto: par('Tu negocio aparece en el directorio y en Google. Cada mes recibes la cuota con 7 días de aviso.', 'Your business appears in the directory and on Google. Each month you get the invoice 7 days ahead.') },
];

/** Garantías comunes a todos los planes: reflejan reglas que el sistema ya aplica. */
const GARANTIAS = [
  { icon: Unlock, titulo: par('Sin permanencia', 'No lock-in'), texto: par('Sin multas ni cláusulas de permanencia: si dejas de pagar, tu negocio solo se oculta hasta que vuelvas.', 'No penalties or lock-in clauses: if you stop paying, your business is only hidden until you come back.') },
  { icon: HandCoins, titulo: par('Sin comisión por tus ventas', 'No commission on your sales'), texto: par('Lo que vendes en tu local es tuyo. En hospedaje solo se descuenta el costo de la pasarela.', 'What you sell in your shop is yours. For lodging, only the payment gateway cost is deducted.') },
  { icon: RefreshCw, titulo: par('Cambia de plan sin costo', 'Change plans for free'), texto: par('Sube o baja de plan; el cambio aplica desde la siguiente cuota.', 'Upgrade or downgrade; the change applies from the next fee.') },
  { icon: PauseCircle, titulo: par('Periodo de gracia', 'Grace period'), texto: par('Si se te pasa la fecha tienes 5 días para pagar sin perder nada; al pagar te reactivamos al instante.', 'If you miss the date you have 5 days to pay without losing anything; once you pay we reactivate you instantly.') },
  { icon: ShieldCheck, titulo: par('Tus datos son tuyos', 'Your data is yours'), texto: par('Tratamos tu información según la Ley 1581 de 2012 y puedes descargarla desde tu cuenta.', 'We handle your information under Colombian Law 1581 of 2012 and you can download it from your account.') },
  { icon: FileText, titulo: par('Precio fijo y claro', 'Clear, fixed price'), texto: par('Pagas el valor del plan en pesos, sin cobros ocultos. Recibes por correo el comprobante de cada pago.', 'You pay the plan price in pesos, with no hidden charges. You get a receipt by email for each payment.') },
];

export default async function ParaNegociosPage() {
  const [plans, categories] = await Promise.all([
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
  ]);
  const tr = await getTr();
  const idioma = await getIdioma();
  return (
    <>
      <JsonLd
        data={[
          migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: tr("Para negocios", "For businesses"), ruta: '/para-negocios' }]),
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
          <p className="script text-3xl text-naranja-300">{tr("Para negocios", "For businesses")}</p>
          <h1 className="mt-1 max-w-2xl text-4xl font-bold sm:text-5xl">{tr("Que cada viajero que llega encuentre tu negocio", "Let every visitor find your business")}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            {tr("Quien visita Villeta, Sasaima o La Vega necesita una droguería, pan caliente, un lugar donde dormir o la tienda de la esquina. Publica tu negocio por una mensualidad fija, sin comisiones por venta.", "Anyone visiting Villeta, Sasaima or La Vega needs a pharmacy, fresh bread, a place to sleep or the corner shop. List your business for a fixed monthly fee, with no sales commission.")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cuenta/negocios/nuevo" className="btn-primary">{tr("Registrar mi negocio", "Register my business")}</Link>
            <a href="#planes" className="btn border border-white/40 text-white hover:bg-white/10">{tr("Ver planes", "See plans")}</a>
          </div>
        </div>
      </section>

      <section className="container-tc py-14">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">{tr("Cualquier negocio, cualquier categoría", "Any business, any category")}</h2>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {categories.map((c, i) => (
            <li key={c.slug} className="reveal" data-reveal="zoom" style={{ '--reveal-delay': `${i * 50}ms` } as React.CSSProperties}>
              <span className="chip"><BusinessIcon icon={c.icon} className="h-4 w-4 text-naranja-600" />{nombreCategoria(c, idioma)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-arena py-16">
        <div className="container-tc">
          <h2 className="reveal text-center text-3xl font-bold text-selva-900">{tr("Así funciona", "How it works")}</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.titulo[0]} className="reveal card p-6" style={{ '--reveal-delay': `${i * 90}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-naranja-100 text-naranja-700"><p.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-semibold text-selva-900">{i + 1}. {tr(p.titulo)}</h3>
                <p className="mt-1 text-sm text-pizarra">{tr(p.texto)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="planes" className="container-tc scroll-mt-24 py-16">
        <h2 className="reveal text-center text-3xl font-bold text-selva-900">{tr("Planes mensuales", "Monthly plans")}</h2>
        <p className="reveal mx-auto mt-2 max-w-xl text-center text-pizarra">{tr("Precios en pesos colombianos por mes. Paga por 1, 6, 12, 24, 36 o 48 meses, o la cantidad que quieras. Puedes cambiar de plan y aplica desde la siguiente cuota.", "Prices in Colombian pesos per month. Pay for 1, 6, 12, 24, 36 or 48 months, or any number you like. You can change plans and it applies from the next fee.")}</p>
        <PlazoPlanes plans={plans} />
        <div className="mt-12 grid items-stretch gap-6 md:grid-cols-3">
          {plans.map((p, i) => {
            const premium = p.slug === 'premium';
            const masElegido = p.isFeatured && !premium;
            return (
              <article
                key={p.id}
                data-testid={`plan-${p.slug}`}
                className={cn(
                  'reveal relative flex flex-col rounded-xl2 p-7 transition duration-500 hover:-translate-y-1.5',
                  premium
                    ? 'plan-premium text-white shadow-suave md:-my-4 md:py-11'
                    : cn('bg-white shadow-tarjeta ring-1 ring-selva-900/5 hover:shadow-suave', masElegido && 'ring-2 ring-naranja-500'),
                )}
                style={{ '--reveal-delay': `${i * 100}ms` } as React.CSSProperties}
              >
                {masElegido && <span className="absolute -top-3 left-7 rounded-full bg-naranja-500 px-3 py-0.5 text-xs font-semibold text-tinta">{tr("Más elegido", "Most popular")}</span>}
                {premium && (
                  <span className="absolute -top-3.5 left-7 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-miel-300 to-naranja-400 px-3 py-1 text-xs font-bold text-tinta shadow">
                    <Crown className="h-3.5 w-3.5" aria-hidden /> {tr('Exclusivo', 'Exclusive')}
                  </span>
                )}
                <h3 className={cn('flex items-center gap-2 text-xl font-bold', premium ? 'text-white' : 'text-selva-900')}>
                  {premium && <Crown className="h-5 w-5 text-miel-300" aria-hidden />}
                  {p.name}
                </h3>
                <p className={cn('mt-1 text-sm', premium ? 'text-white/75' : 'text-pizarra')}>{p.description}</p>
                <p className="mt-5">
                  <span className={cn('text-3xl font-bold', premium ? 'text-white' : 'text-selva-900')}>{formatCOP(p.priceCop)}</span>
                  <span className={cn('text-sm', premium ? 'text-white/70' : 'text-pizarra')}>{tr(" / mes", " / month")}</span>
                </p>
                <ul className="mt-5 space-y-2 text-sm">
                  {p.features.map((f, j) => {
                    const exclusivo = premium && j > 0;
                    return (
                      <li key={f} className={cn('flex gap-2', exclusivo && 'font-medium')}>
                        {exclusivo
                          ? <Gem className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />
                          : <Check className={cn('mt-0.5 h-4 w-4 shrink-0', premium ? 'text-naranja-300' : 'text-selva-600')} aria-hidden />}
                        {f}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-auto pt-7">
                  <Link
                    href={`/cuenta/negocios/nuevo?plan=${p.slug}`}
                    className={cn('w-full', premium ? 'btn bg-gradient-to-r from-miel-300 to-naranja-400 text-tinta shadow-lg hover:brightness-105' : p.isFeatured ? 'btn-primary' : 'btn-ghost')}
                  >
                    {tr(`Elegir ${p.name}`, `Choose ${p.name}`)}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <ul className="reveal mt-14 grid gap-4 rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 sm:grid-cols-2 lg:grid-cols-3" aria-label={tr("Garantías en todos los planes", "Guarantees on every plan")}>
          {GARANTIAS.map((g) => (
            <li key={g.titulo[0]} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><g.icon className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm">
                <span className="block font-semibold text-selva-900">{tr(g.titulo)}</span>
                <span className="text-pizarra">{tr(g.texto)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-tc pb-16">
        <div className="reveal grid gap-6 rounded-xl2 bg-gradient-to-br from-anil-100 via-naranja-50 to-miel-100 p-8 md:grid-cols-[auto_1fr]">
          <PauseCircle className="h-10 w-10 text-anil-700" aria-hidden />
          <div>
            <h2 className="text-xl font-bold text-selva-900">{tr("Reglas claras de pago", "Clear payment rules")}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-tinta/90">
              <li>{tr("La cuota se genera cada mes y te avisamos 7 días antes del vencimiento.", "The fee is issued every month and we notify you 7 days before it is due.")}</li>
              <li>{tr("Pagas en línea con Wompi (PSE, Nequi, Daviplata, tarjeta) o en efectivo con la administración.", "Pay online with Wompi (PSE, Nequi, Daviplata, card) or in cash with the administration.")}</li>
              <li className="list-none"><LogosPago metodos={MEDIOS_WOMPI} etiqueta={tr("Medios de pago de la cuota", "Fee payment methods")} className="-ml-5 mt-1" /></li>
              <li>{tr('Si la cuota no se paga, tienes ', 'If the fee is not paid, you have ')}<strong>{tr('5 días de gracia', '5 grace days')}</strong>{tr('. Después, el negocio se desactiva del directorio.', '. After that, the business is deactivated from the directory.')}</li>
              <li>{tr("Al ponerte al día, el negocio se reactiva automáticamente. No pierdes tu ficha ni tu información.", "Once you catch up, the business is reactivated automatically. You don’t lose your listing or your information.")}</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
