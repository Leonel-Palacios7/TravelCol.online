import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BarChart3, CalendarDays, Eye, MapPinned, MessageCircle, Phone, Store, Globe } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGetOrNull } from '@/lib/api-server';
import { formatDate } from '@/lib/format';
import type { InformeConvenio } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Informe de visitas', robots: { index: false, follow: false } };

const PERIODOS = [30, 90, 365] as const;

/** Informe privado de una licencia municipal: solo cifras agregadas, sin datos de personas. */
export default async function InformePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ dias?: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const pedido = Number((await searchParams).dias);
  const dias = (PERIODOS as readonly number[]).includes(pedido) ? pedido : 30;
  const inf = await apiGetOrNull<InformeConvenio>(`/convenios/informe/${token}?dias=${dias}`, { auth: false });
  if (!inf) notFound();
  const tr = await getTr();
  const max = Math.max(1, ...inf.visitas.map((v) => v.vistas));
  const contactos = [
    { icon: MessageCircle, label: 'WhatsApp', n: inf.contactos.whatsapp },
    { icon: Phone, label: tr('Llamadas', 'Calls'), n: inf.contactos.llamadas },
    { icon: MapPinned, label: tr('Cómo llegar', 'Directions'), n: inf.contactos.comoLlegar },
    { icon: Globe, label: tr('Sitio web', 'Website'), n: inf.contactos.web },
  ];
  const n = (x: number) => x.toLocaleString(tr.idioma === 'en' ? 'en-US' : 'es-CO');
  return (
    <>
      <PageHeader eyebrow={tr('Informe privado', 'Private report')} title={tr(`Turismo en ${inf.municipio.name}`, `Tourism in ${inf.municipio.name}`)}>
        {tr(`Para ${inf.entidad}. Licencia vigente del ${inf.vigencia.desde} al ${inf.vigencia.hasta}. Solo cifras agregadas, sin datos de personas.`, `For ${inf.entidad}. License valid from ${inf.vigencia.desde} to ${inf.vigencia.hasta}. Aggregated figures only, no personal data.`)}
      </PageHeader>
      <section className="container-tc space-y-8 py-10" data-testid="informe-convenio">
        <nav aria-label={tr('Periodo', 'Period')} className="flex flex-wrap gap-2">
          {PERIODOS.map((p) => (
            <Link key={p} href={`/informe/${token}?dias=${p}`} className={cn('rounded-full px-4 py-1.5 text-sm font-semibold ring-1', p === dias ? 'bg-naranja-500 text-tinta ring-naranja-500' : 'bg-white text-selva-900 ring-selva-900/10 hover:ring-naranja-400')} aria-current={p === dias ? 'page' : undefined}>
              {p === 365 ? tr('Último año', 'Last year') : tr(`Últimos ${p} días`, `Last ${p} days`)}
            </Link>
          ))}
        </nav>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5"><Eye className="h-5 w-5 text-naranja-600" aria-hidden /><p className="mt-2 text-3xl font-bold text-selva-900" data-testid="total-vistas">{n(inf.totalVistas)}</p><p className="text-sm text-pizarra">{tr('Visitas a fichas de negocios del municipio', 'Views of the town’s business listings')}</p></div>
          <div className="card p-5"><MessageCircle className="h-5 w-5 text-naranja-600" aria-hidden /><p className="mt-2 text-3xl font-bold text-selva-900">{n(contactos.reduce((a, c) => a + c.n, 0))}</p><p className="text-sm text-pizarra">{tr('Contactos a negocios (WhatsApp, llamadas, cómo llegar, web)', 'Business contacts (WhatsApp, calls, directions, web)')}</p></div>
          <div className="card p-5"><Store className="h-5 w-5 text-naranja-600" aria-hidden /><p className="mt-2 text-3xl font-bold text-selva-900">{n(inf.negociosActivos)}</p><p className="text-sm text-pizarra">{tr('Negocios publicados hoy', 'Businesses listed today')}</p></div>
        </div>

        <section className="card p-6" aria-labelledby="visitas-dia">
          <h2 id="visitas-dia" className="flex items-center gap-2 font-semibold text-selva-900"><BarChart3 className="h-5 w-5 text-naranja-600" aria-hidden />{tr('Visitas por día', 'Views per day')}</h2>
          <p className="text-xs text-pizarra">{inf.periodo.desde} → {inf.periodo.hasta}</p>
          <div className="mt-4 flex h-40 items-end gap-px" role="img" aria-label={tr(`Visitas por día; máximo ${max} en un día`, `Views per day; highest ${max} in a day`)}>
            {inf.visitas.map((v) => (
              <span key={v.dia} title={`${v.dia}: ${v.vistas}`} className="flex-1 rounded-t bg-naranja-400" style={{ height: `${Math.max(2, (v.vistas / max) * 100)}%`, opacity: v.vistas ? 1 : 0.25 }} />
            ))}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-6" aria-labelledby="contactos">
            <h2 id="contactos" className="font-semibold text-selva-900">{tr('Contactos por canal', 'Contacts by channel')}</h2>
            <ul className="mt-4 space-y-2">
              {contactos.map((c) => (
                <li key={c.label} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><c.icon className="h-4 w-4 text-selva-700" aria-hidden />{c.label}</span><strong>{n(c.n)}</strong></li>
              ))}
            </ul>
          </section>
          <section className="card p-6" aria-labelledby="mas-vistos">
            <h2 id="mas-vistos" className="font-semibold text-selva-900">{tr('Negocios más vistos', 'Most viewed businesses')}</h2>
            {inf.masVistos.length ? (
              <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm">
                {inf.masVistos.map((b) => <li key={b.nombre}>{b.slug ? <Link href={`/negocios/${b.slug}`} className="hover:underline">{b.nombre}</Link> : b.nombre} <span className="text-pizarra">· {n(b.vistas)}</span></li>)}
              </ol>
            ) : <p className="mt-4 text-sm text-pizarra">{tr('Aún no hay visitas en este periodo.', 'No views in this period yet.')}</p>}
          </section>
        </div>

        <section className="card p-6" aria-labelledby="eventos-informe">
          <h2 id="eventos-informe" className="flex items-center gap-2 font-semibold text-selva-900"><CalendarDays className="h-5 w-5 text-naranja-600" aria-hidden />{tr('Eventos publicados en la agenda', 'Events published in the agenda')}</h2>
          {inf.eventos.length ? (
            <ul className="mt-4 space-y-1.5 text-sm">
              {inf.eventos.map((e) => <li key={e.slug}><Link href={`/eventos/${e.slug}`} className="hover:underline">{e.title}</Link> <span className="text-pizarra">· {formatDate(e.startsAt, tr.idioma)}</span></li>)}
            </ul>
          ) : <p className="mt-4 text-sm text-pizarra">{tr('No hay eventos publicados en este periodo.', 'No events published in this period.')}</p>}
        </section>
        <p className="text-xs text-pizarra">{tr('Este enlace es privado: compártelo solo con el equipo de la alcaldía y del punto de información turística.', 'This link is private: share it only with the town hall and tourist information point team.')}</p>
      </section>
    </>
  );
}
