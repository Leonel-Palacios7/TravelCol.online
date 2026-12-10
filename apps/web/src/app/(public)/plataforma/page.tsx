import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, BedDouble, Briefcase, CalendarHeart, Camera, Compass, Globe2, Handshake, Landmark, LineChart, Map, Megaphone, Package,
  PartyPopper, Route, ShieldCheck, Smartphone, Sparkles, Store, Target, Ticket, TrendingUp, Users, Wand2, type LucideIcon,
} from 'lucide-react';
import { TornEdge } from '@/components/ui/TornEdge';
import { getIdioma } from '@/lib/i18n/server';

export const metadata: Metadata = {
  title: 'La plataforma: modelo, servicios y hoja de ruta',
  description:
    'TravelCol.online es la plataforma de descubrimiento comercial, turístico y de servicios locales de Villeta, Sasaima y La Vega: conecta negocios, turistas y habitantes.',
  alternates: { canonical: '/plataforma' },
};

type Estado = 'disponible' | 'ruta';
interface Servicio { Icon: LucideIcon; es: string; en: string; dEs: string; dEn: string; estado: Estado; href?: string }

const SERVICIOS: Servicio[] = [
  { Icon: Store, es: 'Directorio comercial y turístico', en: 'Business and tourism directory', dEs: 'Restaurantes, hospedajes, fincas, tiendas, droguerías y servicios por categoría, con fotos, horario, dirección, mapa y WhatsApp.', dEn: 'Restaurants, lodging, farms, shops, pharmacies and services by category, with photos, hours, address, map and WhatsApp.', estado: 'disponible', href: '/negocios' },
  { Icon: Compass, es: 'Turismo y experiencias', en: 'Tourism and experiences', dEs: 'Cascadas, senderos, trapiches, gastronomía y cultura con anfitriones locales, reserva y pago en línea.', dEn: 'Waterfalls, trails, sugar mills, food and culture with local hosts, with online booking and payment.', estado: 'disponible', href: '/experiencias' },
  { Icon: BedDouble, es: 'Reservas de hospedaje', en: 'Lodging bookings', dEs: 'Disponibilidad por noche, pago seguro con Wompi y confirmación inmediata en hoteles con RNT verificado.', dEn: 'Nightly availability, secure Wompi payment and instant confirmation at hotels with a verified tourism registry.', estado: 'disponible', href: '/negocios' },
  { Icon: CalendarHeart, es: 'Eventos y calendario de fiestas', en: 'Events and festival calendar', dEs: 'Fiestas, conciertos y ferias por municipio, publicados por organizadores tras moderación, con opción de evento destacado.', dEn: 'Festivals, concerts and fairs by town, posted by organizers after review, with a featured-event option.', estado: 'disponible', href: '/eventos' },
  { Icon: Landmark, es: 'Historia y datos curiosos', en: 'History and fun facts', dEs: 'La historia de cada pueblo con línea del tiempo, fuentes y fechas especiales.', dEn: 'Each town’s history with a timeline, sources and special dates.', estado: 'disponible', href: '/historia' },
  { Icon: ShieldCheck, es: 'Sello Verificado y reportes', en: 'Verified badge and reports', dEs: 'Revisión de RUT, Cámara de Comercio o RNT, y reporte de negocios con información incorrecta.', dEn: 'Review of tax ID, chamber of commerce or tourism registry, and reports for businesses with wrong information.', estado: 'disponible', href: '/como-funciona' },
  { Icon: Briefcase, es: 'Panel empresarial', en: 'Business dashboard', dEs: 'Cada negocio administra su ficha, reservas, ingresos, reseñas y mensajes desde su cuenta.', dEn: 'Each business manages its listing, bookings, revenue, reviews and messages from its account.', estado: 'disponible', href: '/para-negocios' },
  { Icon: Smartphone, es: 'Web instalable, bilingüe y con modo oscuro', en: 'Installable, bilingual web with dark mode', dEs: 'Se abre como una app desde la pantalla de inicio, en español o inglés.', dEn: 'Opens like an app from the home screen, in Spanish or English.', estado: 'disponible' },
  { Icon: LineChart, es: 'Métricas para negocios', en: 'Business analytics', dEs: 'Visitas a la ficha, clics de WhatsApp y llamadas, solicitudes y rendimiento de la publicación.', dEn: 'Listing views, WhatsApp and call clicks, requests and listing performance.', estado: 'ruta' },
  { Icon: Route, es: 'Mapas, rutas y senderos', en: 'Maps, routes and trails', dEs: 'Caminos históricos, ciclorrutas y caminatas con distancia, desnivel, duración, dificultad y GPX descargable.', dEn: 'Historic trails, cycling and hiking routes with distance, elevation, duration, difficulty and downloadable GPX.', estado: 'ruta' },
  { Icon: Wand2, es: 'Planificador inteligente de viajes', en: 'Smart trip planner', dEs: 'Itinerario día por día según viajeros, fechas, mascotas y gustos, con negocios del directorio, presupuesto y distancias.', dEn: 'A day-by-day itinerary based on travelers, dates, pets and tastes, with directory businesses, budget and distances.', estado: 'ruta' },
  { Icon: BadgeCheck, es: 'Pueblo Seguro', en: 'Safe Town', dEs: 'Teléfonos de emergencia, Policía, Bomberos, hospital y Gestión del Riesgo de cada municipio, validados con la alcaldía.', dEn: 'Emergency numbers, police, fire department, hospital and risk management for each town, validated with the town hall.', estado: 'ruta' },
  { Icon: Package, es: 'Paquetes turísticos', en: 'Tour packages', dEs: 'Alojamiento, transporte, alimentación, guías y visitas a trapiches en un solo plan, con el soporte contractual requerido.', dEn: 'Lodging, transport, meals, guides and sugar-mill visits in one plan, with the required contracts in place.', estado: 'ruta' },
  { Icon: Camera, es: 'Agencia digital', en: 'Digital agency', dEs: 'Fotografía, video, identidad corporativa y logotipo, páginas web, SEO, redes y publicidad para los negocios del directorio.', dEn: 'Photography, video, branding and logo, websites, SEO, social media and advertising for directory businesses.', estado: 'ruta' },
];

const INGRESOS = [
  { Icon: Store, es: 'Planes para negocios', en: 'Business plans', dEs: 'Suscripción mensual o por meses según el plan de visibilidad.', dEn: 'Monthly or multi-month subscription based on the visibility plan.', estado: 'disponible' as Estado },
  { Icon: Ticket, es: 'Comisión por reserva', en: 'Booking commission', dEs: 'Porcentaje sobre experiencias y hospedajes pagados en la plataforma.', dEn: 'A percentage of experiences and lodging paid through the platform.', estado: 'disponible' as Estado },
  { Icon: Megaphone, es: 'Eventos destacados', en: 'Featured events', dEs: 'Pauta para que un evento resalte en el calendario de su municipio.', dEn: 'Advertising so an event stands out in its town’s calendar.', estado: 'disponible' as Estado },
  { Icon: Package, es: 'Paquetes turísticos', en: 'Tour packages', dEs: 'Intermediación o venta directa, según el modelo contractual.', dEn: 'Brokerage or direct sales, depending on the contract model.', estado: 'ruta' as Estado },
  { Icon: Camera, es: 'Servicios de agencia', en: 'Agency services', dEs: 'Contenido, web, SEO y publicidad: el directorio capta los clientes.', dEn: 'Content, web, SEO and ads: the directory brings in the clients.', estado: 'ruta' as Estado },
];

export default async function PlataformaPage() {
  const idioma = await getIdioma();
  const L = (es: string, en: string) => (idioma === 'en' ? en : es);
  const disponibles = SERVICIOS.filter((s) => s.estado === 'disponible').length;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-selva-950 text-white">
        <span aria-hidden className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-naranja-500/30 blur-3xl" />
        <span aria-hidden className="absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-anil-500/25 blur-3xl" />
        <div className="relative container-tc py-16 sm:py-24">
          <p className="script text-3xl text-naranja-200">{L('La plataforma', 'The platform')}</p>
          <h1 className="mt-2 max-w-4xl text-4xl leading-tight font-bold sm:text-6xl">
            {L('Descubrimiento comercial, turístico y de servicios locales, en un solo portal', 'Business, tourism and local-services discovery, in one portal')}
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-white/85">
            {L(
              'TravelCol.online reúne en un solo lugar los establecimientos, alojamientos, restaurantes, fincas, actividades, comercios y servicios de Villeta, Sasaima y La Vega, y convierte el interés por conocer cada municipio en visitas y ventas para sus negocios.',
              'TravelCol.online brings together the establishments, lodging, restaurants, farms, activities, shops and services of Villeta, Sasaima and La Vega, turning interest in each town into visits and sales for its businesses.',
            )}
          </p>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { v: '3', k: L('municipios', 'towns') },
              { v: '3', k: L('públicos conectados', 'audiences connected') },
              { v: '2', k: L('pilares de crecimiento', 'growth pillars') },
              { v: String(disponibles), k: L('servicios en operación', 'services live') },
            ].map((x) => (
              <div key={x.k} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                <dt className="sr-only">{x.k}</dt>
                <dd className="text-4xl font-bold text-miel-300">{x.v}</dd>
                <dd className="text-sm text-white/80">{x.k}</dd>
              </div>
            ))}
          </dl>
        </div>
        <TornEdge position="bottom" color="#fffaf5" />
      </section>

      <section className="container-tc py-16" aria-labelledby="modelo">
        <p className="eyebrow flex items-center gap-2"><Handshake className="h-4 w-4" aria-hidden />{L('Modelo de negocio digital', 'Digital business model')}</p>
        <h2 id="modelo" className="mt-1 max-w-3xl text-3xl font-bold text-selva-900 sm:text-4xl">{L('Un mercado de tres lados que se refuerzan entre sí', 'A three-sided marketplace where each side strengthens the others')}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { Icon: Store, t: L('Negocios locales', 'Local businesses'), d: L('Promocionan sus productos, servicios y establecimientos, reciben contactos directos por WhatsApp y venden reservas en línea.', 'Promote their products, services and establishments, get direct WhatsApp contacts and sell bookings online.') },
            { Icon: Compass, t: L('Turistas y visitantes', 'Tourists and visitors'), d: L('Encuentran dónde hospedarse, comer, comprar y qué hacer, con información confiable y verificada.', 'Find where to stay, eat, shop and what to do, with reliable, verified information.') },
            { Icon: Users, t: L('Habitantes y clientes', 'Residents and customers'), d: L('Buscan servicios y establecimientos de su municipio con horario, ubicación y contacto al día.', 'Look for services and businesses in their town with up-to-date hours, location and contact.') },
          ].map(({ Icon, t, d }) => (
            <article key={t} className="rounded-[1.75rem] bg-white p-7 shadow-tarjeta ring-1 ring-naranja-100">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-naranja-50 text-naranja-600"><Icon className="h-6 w-6" aria-hidden /></span>
              <h3 className="mt-4 text-xl font-semibold text-selva-900">{t}</h3>
              <p className="mt-2 text-pizarra">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-arena py-16" aria-labelledby="pilares">
        <div className="container-tc">
          <p className="eyebrow flex items-center gap-2"><Target className="h-4 w-4" aria-hidden />{L('Estrategia', 'Strategy')}</p>
          <h2 id="pilares" className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl">{L('Dos pilares de crecimiento', 'Two growth pillars')}</h2>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {[
              { n: '01', Icon: Sparkles, t: L('Atracción de usuarios', 'User acquisition'), d: L('Contenido que trae visitantes de forma orgánica y recurrente.', 'Content that brings visitors organically and repeatedly.'), items: [L('Contenido turístico e historia de cada municipio', 'Tourism content and each town’s history'), L('Calendario de fiestas y eventos', 'Festival and event calendar'), L('Rutas y senderos (hoja de ruta)', 'Routes and trails (roadmap)'), L('Planificador de viajes (hoja de ruta)', 'Trip planner (roadmap)')] },
              { n: '02', Icon: TrendingUp, t: L('Generación de oportunidades', 'Opportunity generation'), d: L('Cada visita se convierte en contacto, reserva o venta para un negocio local.', 'Every visit turns into a contact, booking or sale for a local business.'), items: [L('Directorio con fichas completas', 'Directory with complete listings'), L('Posicionamiento por planes de visibilidad', 'Ranking through visibility plans'), L('Contacto directo por WhatsApp y llamada', 'Direct contact via WhatsApp and phone'), L('Reservas y pagos en línea', 'Online bookings and payments')] },
            ].map((p) => (
              <article key={p.n} className="relative overflow-hidden rounded-[1.75rem] bg-white p-8 shadow-tarjeta ring-1 ring-naranja-100">
                <span aria-hidden className="absolute -top-4 right-4 text-8xl font-bold text-naranja-100">{p.n}</span>
                <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-selva-900 text-miel-300"><p.Icon className="h-6 w-6" aria-hidden /></span>
                <h3 className="relative mt-4 text-2xl font-semibold text-selva-900">{p.t}</h3>
                <p className="relative mt-1 text-pizarra">{p.d}</p>
                <ul className="relative mt-4 space-y-2">
                  {p.items.map((i) => <li key={i} className="flex items-start gap-2 text-sm text-tinta"><ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-naranja-600" aria-hidden />{i}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container-tc py-16" aria-labelledby="servicios">
        <p className="eyebrow flex items-center gap-2"><Globe2 className="h-4 w-4" aria-hidden />{L('Servicios y funcionalidades', 'Services and features')}</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="servicios" className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl">{L('Lo que ofrece hoy y lo que viene', 'What it offers today and what comes next')}</h2>
          <p className="flex gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-selva-100 px-3 py-1 font-semibold text-selva-800">{L('En operación', 'Live')}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-miel-100 px-3 py-1 font-semibold text-[#7a5600]">{L('Hoja de ruta', 'Roadmap')}</span>
          </p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICIOS.map((s) => {
            const contenido = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-50 text-naranja-600"><s.Icon className="h-5 w-5" aria-hidden /></span>
                  <span className={s.estado === 'disponible' ? 'rounded-full bg-selva-100 px-2.5 py-0.5 text-xs font-semibold text-selva-800' : 'rounded-full bg-miel-100 px-2.5 py-0.5 text-xs font-semibold text-[#7a5600]'}>
                    {s.estado === 'disponible' ? L('En operación', 'Live') : L('Hoja de ruta', 'Roadmap')}
                  </span>
                </div>
                <h3 className="mt-4 font-semibold text-selva-900">{L(s.es, s.en)}</h3>
                <p className="mt-1 text-sm text-pizarra">{L(s.dEs, s.dEn)}</p>
              </>
            );
            return (
              <li key={s.es}>
                {s.href ? (
                  <Link href={s.href} className="block h-full rounded-[1.5rem] bg-white p-6 shadow-tarjeta ring-1 ring-naranja-100 transition hover:-translate-y-0.5 hover:shadow-suave">{contenido}</Link>
                ) : (
                  <div className={`h-full rounded-[1.5rem] p-6 ring-1 ${s.estado === 'disponible' ? 'bg-white shadow-tarjeta ring-naranja-100' : 'border border-dashed border-naranja-200 bg-crema ring-transparent'}`}>{contenido}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-selva-900 py-16 text-white" aria-labelledby="ingresos">
        <div className="container-tc">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-miel-300 uppercase"><TrendingUp className="h-4 w-4" aria-hidden />{L('Fuentes de ingreso', 'Revenue streams')}</p>
          <h2 id="ingresos" className="mt-1 text-3xl font-bold sm:text-4xl">{L('Un modelo diversificado y escalable', 'A diversified, scalable model')}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {INGRESOS.map((r) => (
              <li key={r.es} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                <r.Icon className="h-6 w-6 text-miel-300" aria-hidden />
                <p className="mt-3 font-semibold">{L(r.es, r.en)}</p>
                <p className="mt-1 text-sm text-white/75">{L(r.dEs, r.dEn)}</p>
                <p className="mt-3 text-xs font-semibold text-white/60">{r.estado === 'disponible' ? L('En operación', 'Live') : L('Hoja de ruta', 'Roadmap')}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-tc py-16" aria-labelledby="ruta">
        <p className="eyebrow flex items-center gap-2"><Map className="h-4 w-4" aria-hidden />{L('Hoja de ruta', 'Roadmap')}</p>
        <h2 id="ruta" className="mt-1 text-3xl font-bold text-selva-900 sm:text-4xl">{L('Crecimiento por fases', 'Phased growth')}</h2>
        <ol className="mt-8 grid gap-5 lg:grid-cols-3">
          {[
            { f: L('Fase 1 · En operación', 'Phase 1 · Live'), t: L('Directorio, reservas y contenido', 'Directory, bookings and content'), i: [L('Directorio y comercios en línea', 'Directory and online stores'), L('Experiencias y hospedaje con pago', 'Experiences and lodging with payment'), L('Historia, fiestas y eventos', 'History, festivals and events'), L('Sello Verificado y panel empresarial', 'Verified badge and business dashboard')] },
            { f: L('Fase 2 · Conversión', 'Phase 2 · Conversion'), t: L('Datos y planificación', 'Data and planning'), i: [L('Métricas de visitas y clics para negocios', 'View and click analytics for businesses'), L('Rutas y senderos con GPX', 'Routes and trails with GPX'), L('Planificador inteligente de viajes', 'Smart trip planner'), L('Pueblo Seguro con la alcaldía', 'Safe Town with the town hall')] },
            { f: L('Fase 3 · Expansión', 'Phase 3 · Expansion'), t: L('Nuevas líneas de negocio', 'New business lines'), i: [L('Paquetes turísticos integrados', 'Integrated tour packages'), L('Agencia digital para negocios', 'Digital agency for businesses'), L('Nuevos municipios de la región', 'New towns in the region'), L('Alianzas con alcaldías y gremios', 'Partnerships with town halls and trade groups')] },
          ].map((fase, n) => (
            <li key={fase.f} className={`rounded-[1.75rem] p-7 ring-1 ${n === 0 ? 'bg-naranja-500 text-white ring-naranja-500' : 'bg-white shadow-tarjeta ring-naranja-100'}`}>
              <p className={`text-xs font-semibold tracking-wide uppercase ${n === 0 ? 'text-white/85' : 'text-naranja-700'}`}>{fase.f}</p>
              <h3 className={`mt-1 text-xl font-semibold ${n === 0 ? 'text-white' : 'text-selva-900'}`}>{fase.t}</h3>
              <ul className="mt-4 space-y-2">
                {fase.i.map((x) => <li key={x} className={`flex items-start gap-2 text-sm ${n === 0 ? 'text-white' : 'text-tinta'}`}><PartyPopper className={`mt-0.5 h-4 w-4 shrink-0 ${n === 0 ? 'text-miel-300' : 'text-naranja-600'}`} aria-hidden />{x}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-tc pb-20">
        <div className="grid gap-6 rounded-[2rem] bg-gradient-to-br from-naranja-100 via-naranja-50 to-miel-100 p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h2 className="text-3xl font-bold text-selva-900">{L('Crezcamos juntos', 'Let’s grow together')}</h2>
            <p className="mt-2 text-pizarra">{L('Negocios, alcaldías, organizadores y aliados: hablemos de cómo sumar su oferta a la plataforma.', 'Businesses, town halls, organizers and partners: let’s talk about adding what you offer to the platform.')}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link href="/para-negocios" className="btn-primary">{L('Publica tu negocio', 'List your business')}</Link>
            <Link href="/contacto" className="btn-ghost">{L('Contáctanos', 'Contact us')}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
