import type { Metadata } from 'next';
import Link from 'next/link';
import { BarChart3, CalendarDays, Check, FileSignature, Handshake, Info, Landmark, ShieldCheck } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata: Metadata = {
  title: 'Para alcaldías y puntos de información turística',
  description: 'Pueblo Seguro, agenda de eventos y estadísticas de visitas para la alcaldía y el punto de información turística de tu municipio. Licencia anual o patrocinio.',
  alternates: { canonical: '/para-alcaldias' },
};

/**
 * Oferta institucional (Leonel, 11-dic-2026): Pueblo Seguro, agenda de eventos y estadísticas de visitas
 * sirven a la alcaldía y al punto de información turística; se venden como licencia anual o patrocinio.
 * Sin precios publicados: se cotiza por municipio.
 */
export default async function ParaAlcaldiasPage() {
  const tr = await getTr();
  const modulos = [
    {
      icon: ShieldCheck, href: '/destinos/villeta/seguro',
      t: tr('Pueblo Seguro', 'Safe Town'),
      d: tr('Guía de seguridad del municipio con líneas de emergencia, contactos oficiales (alcaldía, policía, bomberos, hospital, defensa civil) y consejos para el visitante.', 'Town safety guide with emergency lines, official contacts (town hall, police, fire department, hospital, civil defense) and visitor tips.'),
      i: [tr('Actualizamos los números oficiales que nos envíe la alcaldía', 'We update the official numbers the town hall sends us'), tr('Líneas nacionales cuando falta un número local', 'National lines when a local number is missing')],
    },
    {
      icon: CalendarDays, href: '/eventos',
      t: tr('Agenda de eventos y calendario de fiestas', 'Events agenda and festival calendar'),
      d: tr('La programación oficial del municipio en un solo lugar: fiestas patronales, ferias, cultura y deporte, con fecha, lugar y cómo llegar.', 'The town’s official schedule in one place: patron saint festivals, fairs, culture and sports, with date, venue and directions.'),
      i: [tr('Revisión prioritaria de los eventos oficiales', 'Priority review of official events'), tr('Eventos institucionales destacados en la agenda', 'Institutional events featured in the agenda')],
    },
    {
      icon: BarChart3, href: '/contacto?tipo=PETICION',
      t: tr('Estadísticas de visitas', 'Visit statistics'),
      d: tr('Cuántas personas consultan la guía del municipio, sus negocios y sus eventos, mes a mes. Útil para el plan de desarrollo turístico y los informes de gestión.', 'How many people view the town guide, its businesses and its events, month by month. Useful for the tourism development plan and management reports.'),
      i: [tr('Enlace privado con el informe al día: últimos 30, 90 o 365 días', 'Private link with an up-to-date report: last 30, 90 or 365 days'), tr('Visitas por día, contactos por canal, negocios más vistos y eventos; sin datos de personas', 'Views per day, contacts by channel, most viewed businesses and events; no personal data')],
    },
    {
      icon: Info, href: '/destinos',
      t: tr('Punto de información turística', 'Tourist information point'),
      d: tr('La guía del municipio en TravelCol sirve como punto de información en línea, con mapas, sitios, historia y el directorio de comercio local.', 'The town guide on TravelCol works as an online information point, with maps, sights, history and the local business directory.'),
      i: [tr('Código QR hacia la guía, para la oficina de turismo y la terminal', 'QR code to the guide, for the tourist office and the bus terminal'), tr('Disponible en español e inglés', 'Available in Spanish and English')],
    },
  ];
  const formas = [
    { icon: FileSignature, t: tr('Licencia anual', 'Annual license'), d: tr('La alcaldía contrata el servicio por un año: los cuatro módulos para su municipio, el informe privado de visitas y acompañamiento del equipo. Se formaliza con contrato y factura.', 'The town hall hires the service for one year: all four modules for its town, the private visits report and team support. Formalized with a contract and invoice.') },
    { icon: Handshake, t: tr('Patrocinio', 'Sponsorship'), d: tr('Una entidad o empresa patrocina la guía del municipio (por ejemplo, Pueblo Seguro o el calendario de fiestas) y en la guía aparece «Con el apoyo de» con su nombre y enlace.', 'An organization or company sponsors the town guide (for example, Safe Town or the festival calendar) and the guide shows “With the support of” with its name and link.') },
  ];
  return (
    <>
      <PageHeader eyebrow={tr('Para alcaldías', 'For town halls')} title={tr('Turismo municipal, organizado y medible', 'Town tourism, organized and measurable')}>
        {tr('Herramientas para la alcaldía y el punto de información turística: seguridad del visitante, agenda oficial y estadísticas de visitas.', 'Tools for the town hall and the tourist information point: visitor safety, official agenda and visit statistics.')}
      </PageHeader>
      <section className="container-tc py-12" aria-labelledby="modulos">
        <h2 id="modulos" className="sr-only">{tr('Qué incluye', 'What’s included')}</h2>
        <div className="grid gap-6 md:grid-cols-2" data-testid="modulos-alcaldia">
          {modulos.map((m) => (
            <article key={m.t} className="card flex flex-col p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-naranja-100 text-naranja-700"><m.icon className="h-6 w-6" aria-hidden /></span>
              <h3 className="mt-4 text-lg font-semibold text-selva-900">{m.t}</h3>
              <p className="mt-1 text-sm text-pizarra">{m.d}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {m.i.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{x}</li>)}
              </ul>
              <Link href={m.href} className="mt-4 text-sm font-semibold text-naranja-700 hover:underline">{tr('Ver ejemplo', 'See example')}</Link>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-arena py-14" aria-labelledby="formas">
        <div className="container-tc">
          <h2 id="formas" className="text-center text-3xl font-bold text-selva-900">{tr('Dos formas de contratar', 'Two ways to hire')}</h2>
          <div className="mx-auto mt-8 grid max-w-4xl gap-6 md:grid-cols-2" data-testid="formas-alcaldia">
            {formas.map((f) => (
              <article key={f.t} className="card p-6">
                <f.icon className="h-8 w-8 text-anil-700" aria-hidden />
                <h3 className="mt-3 text-xl font-bold text-selva-900">{f.t}</h3>
                <p className="mt-2 text-sm text-tinta/90">{f.d}</p>
              </article>
            ))}
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-pizarra">{tr('El valor se cotiza según el municipio y los módulos. Escríbenos y te enviamos la propuesta.', 'The price is quoted per town and modules. Write to us and we’ll send you the proposal.')}</p>
          <p className="mt-6 text-center">
            <Link href="/contacto?tipo=PETICION" className="btn-primary" data-testid="cta-alcaldia"><Landmark className="h-4 w-4" aria-hidden />{tr('Pedir una propuesta', 'Request a proposal')}</Link>
          </p>
        </div>
      </section>
    </>
  );
}
