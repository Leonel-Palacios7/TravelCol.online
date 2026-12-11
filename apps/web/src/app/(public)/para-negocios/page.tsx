import type { Metadata } from 'next';
import { nombreCategoria } from '@/lib/i18n/categorias';
import { par } from '@/lib/i18n/idioma';
import { getTr, getIdioma } from '@/lib/i18n/server';
import Link from 'next/link';
import { PlazoPlanes } from '@/components/negocios/PlazoPlanes';
import { ComparativaPlanes } from '@/components/negocios/ComparativaPlanes';
import { TarjetasPlanes } from '@/components/negocios/TarjetasPlanes';
import { CalendarClock, CreditCard, Eye, FileText, HandCoins, CalendarDays, House, Landmark, PartyPopper, PauseCircle, RefreshCw, ShieldCheck, Sparkles, Store, Unlock } from 'lucide-react';
import { EXTRA_MAX_SEMANAS, EXTRA_PRECIOS, VITRINA_CUPOS_DEFAULT, type ExtraType } from '@travelcol/contracts';
import { formatCOP } from '@/lib/format';
import { apiGet } from '@/lib/api-server';
import type { BusinessCategoryRow, ExtrasPrecios, PlanRow } from '@/lib/types';
import { FOTOS } from '@/lib/fotos';
import { abs, migasJsonLd } from '@/lib/seo';
import { Foto } from '@/components/ui/Foto';
import { JsonLd } from '@/components/seo/JsonLd';
import { BusinessIcon } from '@/components/negocios/BusinessIcon';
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
  { icon: CreditCard, titulo: par('Gratis o con tu plan', 'Free or with your plan'), texto: par('Con el plan Gratis quedas publicado sin pagar nada. En Destacado o Premium pagas la primera cuota con Wompi (PSE, Nequi, Daviplata o tarjeta) o en efectivo.', 'On the Free plan you go live without paying. On Featured or Premium you pay the first invoice with Wompi (PSE, Nequi, Daviplata or card) or in cash.') },
  { icon: CalendarClock, titulo: par('Queda publicado', 'You are live'), texto: par('Tu negocio aparece en el directorio y en Google. Cada mes recibes la cuota con 7 días de aviso.', 'Your business appears in the directory and on Google. Each month you get the invoice 7 days ahead.') },
];

/** Garantías comunes a todos los planes: reflejan reglas que el sistema ya aplica. */
const GARANTIAS = [
  { icon: Unlock, titulo: par('Sin permanencia', 'No lock-in'), texto: par('Sin multas ni cláusulas de permanencia: si dejas de pagar, tu negocio solo se oculta hasta que vuelvas.', 'No penalties or lock-in clauses: if you stop paying, your business is only hidden until you come back.') },
  { icon: HandCoins, titulo: par('0 % de comisión con plan pago', '0% commission on a paid plan'), texto: par('Con Destacado o Premium no pagas comisión por habitaciones ni experiencias vendidas en TravelCol. En el plan Gratis es 8 % en hospedaje y 12 % en experiencias.', 'With Featured or Premium you pay no commission on rooms or experiences sold on TravelCol. On the Free plan it is 8% for lodging and 12% for experiences.') },
  { icon: RefreshCw, titulo: par('Cambia de plan sin costo', 'Change plans for free'), texto: par('Sube o baja de plan; el cambio aplica desde la siguiente cuota.', 'Upgrade or downgrade; the change applies from the next fee.') },
  { icon: PauseCircle, titulo: par('Periodo de gracia', 'Grace period'), texto: par('Si se te pasa la fecha tienes 5 días para pagar sin perder nada; al pagar te reactivamos al instante.', 'If you miss the date you have 5 days to pay without losing anything; once you pay we reactivate you instantly.') },
  { icon: ShieldCheck, titulo: par('Tus datos son tuyos', 'Your data is yours'), texto: par('Tratamos tu información según la Ley 1581 de 2012 y puedes descargarla desde tu cuenta.', 'We handle your information under Colombian Law 1581 of 2012 and you can download it from your account.') },
  { icon: FileText, titulo: par('Precio fijo y claro', 'Clear, fixed price'), texto: par('Pagas el valor del plan en pesos, sin cobros ocultos. Recibes por correo el comprobante de cada pago.', 'You pay the plan price in pesos, with no hidden charges. You get a receipt by email for each payment.') },
];

export default async function ParaNegociosPage() {
  const [plans, categories, extras] = await Promise.all([
    apiGet<PlanRow[]>('/business-plans', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }).catch(() => []),
    apiGet<ExtrasPrecios>('/extras/precios', { auth: false, revalidate: 60 }).catch(() => null),
  ]);
  const precio = (t: ExtraType) => extras?.[t].priceCop ?? EXTRA_PRECIOS[t].priceCop;
  const cupos = extras?.cupos ?? VITRINA_CUPOS_DEFAULT;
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
            {tr("Quien visita Villeta, Sasaima o La Vega necesita una droguería, pan caliente, un lugar donde dormir o la tienda de la esquina. Publica tu negocio por una mensualidad fija y, con plan pago, sin comisiones por venta.", "Anyone visiting Villeta, Sasaima or La Vega needs a pharmacy, fresh bread, a place to sleep or the corner shop. List your business for a fixed monthly fee and, on a paid plan, with no sales commission.")}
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
        <h2 className="reveal aurora text-center text-3xl font-bold text-selva-900">{tr("Elige tu plan", "Choose your plan")}</h2>
        <p className="reveal mx-auto mt-2 max-w-xl text-center text-pizarra">{tr("Empieza gratis y crece cuando quieras. Los planes pagos se cobran en pesos por mes; paga por 1, 6, 12, 24, 36 o 48 meses, o la cantidad que quieras.", "Start for free and grow whenever you want. Paid plans are billed in pesos per month; pay for 1, 6, 12, 24, 36 or 48 months, or any number you like.")}</p>
        <TarjetasPlanes plans={plans} />
        <PlazoPlanes plans={plans.filter((p) => p.priceCop > 0)} />
        <ComparativaPlanes />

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

      <section id="extras" className="container-tc scroll-mt-24 pb-16" aria-labelledby="extras-titulo">
        <h2 id="extras-titulo" className="reveal text-center text-3xl font-bold text-selva-900">{tr('Extras a la carta', 'Extras à la carte')}</h2>
        <p className="reveal mx-auto mt-2 max-w-2xl text-center text-pizarra">{tr('Publicidad por temporada, aparte de tu plan y con cualquier plan, incluso el gratis. Precio fijo, sin comisión y sin permanencia.', 'Seasonal advertising, on top of any plan, even the free one. Fixed price, no commission, no lock-in.')}</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4" data-testid="extras-precios">
          <article className="reveal card flex flex-col gap-3 p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><Sparkles className="h-5 w-5" aria-hidden /></span>
            <h3 className="text-xl font-bold text-selva-900">{tr('Impulso de temporada', 'Seasonal boost')}</h3>
            <p className="text-3xl font-bold text-selva-900">{formatCOP(precio('IMPULSO_TEMPORADA'))} <span className="text-base font-medium text-pizarra">{tr('por semana', 'per week')}</span></p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-tinta/90">
              <li>{tr('Tu negocio sale primero en su categoría y en las búsquedas del directorio, con la etiqueta «Patrocinado».', 'Your business shows first in its category and in directory searches, marked “Sponsored”.')}</li>
              <li>{tr('También aparece en la guía de tu municipio.', 'It also appears in your town guide.')}</li>
              <li>{tr(`Eliges el día de inicio y de 1 a ${EXTRA_MAX_SEMANAS} semanas.`, `You choose the start day and 1 to ${EXTRA_MAX_SEMANAS} weeks.`)}</li>
            </ul>
          </article>
          <article className="reveal card flex flex-col gap-3 p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><PartyPopper className="h-5 w-5" aria-hidden /></span>
            <h3 className="text-xl font-bold text-selva-900">{tr('Evento destacado', 'Featured event')}</h3>
            <p className="text-3xl font-bold text-selva-900">{formatCOP(precio('EVENTO_DESTACADO'))} <span className="text-base font-medium text-pizarra">{tr('pago único', 'one-time')}</span></p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-tinta/90">
              <li>{tr('Tu evento aparece primero en la agenda de eventos, con el sello «Destacado».', 'Your event shows first in the events agenda, with the “Featured” badge.')}</li>
              <li>{tr('Se mantiene destacado hasta que el evento termina.', 'It stays featured until the event ends.')}</li>
              <li>{tr('Publicar el evento sigue siendo gratis; esto es opcional.', 'Publishing the event is still free; this is optional.')}</li>
            </ul>
          </article>
          <article className="reveal card flex flex-col gap-3 p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><House className="h-5 w-5" aria-hidden /></span>
            <h3 className="text-xl font-bold text-selva-900">{tr('Vitrina en el inicio', 'Home page showcase')}</h3>
            <p className="text-3xl font-bold text-selva-900">{formatCOP(precio('VITRINA_INICIO'))} <span className="text-base font-medium text-pizarra">{tr('por semana', 'per week')}</span></p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-tinta/90">
              <li>{tr('Tu negocio en la portada de TravelCol durante la semana que elijas.', 'Your business on the TravelCol home page during the week you choose.')}</li>
              <li>{tr('Solo en semanas de fiestas de tu municipio, fechas especiales (Novena, Navidad, Año Nuevo) o festivos.', 'Only in weeks with your town’s festivals, special dates (Novena, Christmas, New Year) or holidays.')}</li>
              <li>{tr(`${cupos} cupos por semana en cada municipio.`, `${cupos} spots per week in each town.`)}</li>
            </ul>
          </article>
          <article className="reveal card flex flex-col gap-3 p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><CalendarDays className="h-5 w-5" aria-hidden /></span>
            <h3 className="text-xl font-bold text-selva-900">{tr('Vitrina en el calendario', 'Calendar showcase')}</h3>
            <p className="text-3xl font-bold text-selva-900">{formatCOP(precio('VITRINA_CALENDARIO'))} <span className="text-base font-medium text-pizarra">{tr('por semana', 'per week')}</span></p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-tinta/90">
              <li>{tr('Tu negocio en la agenda de eventos y en el calendario de fiestas.', 'Your business in the events agenda and the festival calendar.')}</li>
              <li>{tr('Las mismas semanas de temporada que la vitrina del inicio.', 'The same peak weeks as the home page showcase.')}</li>
              <li>{tr(`${cupos} cupos por semana en cada municipio.`, `${cupos} spots per week in each town.`)}</li>
            </ul>
          </article>
        </div>
        <p className="reveal mt-6 text-center text-sm text-pizarra">
          {tr('Se piden desde tu panel en «Extras y publicidad». Pagas con Wompi y se activan solos, o por transferencia.', 'Request them from your dashboard under “Extras and advertising”. Pay with Wompi and they go live automatically, or by bank transfer.')}{' '}
          <Link href="/cuenta/extras" className="font-semibold text-naranja-700 hover:underline">{tr('Comprar un extra', 'Buy an extra')}</Link>
        </p>
        <p className="reveal mt-4 flex items-center justify-center gap-2 text-sm text-pizarra">
          <Landmark className="h-4 w-4 text-anil-700" aria-hidden />
          {tr('¿Eres una alcaldía o un punto de información turística?', 'Are you a town hall or a tourist information point?')}{' '}
          <Link href="/para-alcaldias" className="font-semibold text-naranja-700 hover:underline">{tr('Mira la licencia para municipios', 'See the license for towns')}</Link>
        </p>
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
