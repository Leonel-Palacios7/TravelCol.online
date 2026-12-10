import Link from 'next/link';
import { BedDouble, Compass, Heart, MapPin, MessagesSquare, Moon, Mountain, PenLine, Sparkles, Wallet } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import type { TravelerDashboard as Data } from '@/lib/dashboard-types';
import { formatDate, formatDuration, formatShort } from '@/lib/format';
import { Foto } from '@/components/ui/Foto';
import { TrendBars } from './charts';
import { compactCOP, fullCOP, thousands } from './format';
import { DashHeader, Kpi, Panel, PanelLink, StatusDot } from './ui';
import { ActividadMunicipio, Asistente } from './modular';

function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export async function TravelerDashboard({ d, name, municipio }: { d: Data; name: string; municipio?: string }) {
  const tr = await getTr();
  const k = d.kpis;
  const next = d.next;
  return (
    <>
      <DashHeader
        name={name}
        role={tr('Viajero', 'Traveler')}
        period={tr('Tu actividad', 'Your activity')}
        figures={[
          { label: tr('Próximos planes', 'Upcoming plans'), value: String(k.upcoming) },
          { label: tr('Gastado · 12 meses', 'Spent · 12 months'), value: compactCOP(k.spentCop12m) },
        ]}
        actions={
          <>
            <Link href="/negocios" className="btn-ghost">{tr("Directorio", "Directory")}</Link>
            <Link href="/experiencias" className="btn-primary"><Compass className="h-4 w-4" aria-hidden />{tr("Explorar experiencias", "Explore experiences")}</Link>
          </>
        }
      >
        {tr("Tus próximos planes en Villeta, Sasaima y La Vega, lo que has vivido y lo que tienes pendiente.", "Your upcoming plans in Villeta, Sasaima and La Vega, what you have enjoyed and what is pending.")}
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          {next ? (
            <Link href={next.href} className="group relative block h-full min-h-[300px] overflow-hidden rounded-xl2 bg-selva-950 text-white shadow-tarjeta">
              {next.image && <Foto src={next.image.url} alt={next.image.alt} sizes="(min-width: 1024px) 40vw, 100vw" prioridad className="opacity-70 transition-transform duration-500 group-hover:scale-105" />}
              {!next.image && <div className="absolute inset-0 bg-gradient-to-br from-selva-700 to-selva-950" aria-hidden />}
              <div className="absolute inset-0 bg-gradient-to-t from-selva-950 via-selva-950/60 to-transparent" aria-hidden />
              <div className="relative flex h-full min-h-[300px] flex-col justify-between p-6">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">{tr("Tu próximo plan", "Your next plan")}</span>
                  <span className="rounded-full bg-naranja-500 px-3 py-1 text-xs font-bold text-tinta">{next.kind === 'HOSPEDAJE' ? 'Hospedaje' : tr("Experiencia", "Experience")}</span>
                </div>
                <div>
                  <p className="text-5xl font-bold tracking-tight tabular-nums">{daysUntil(next.at)}<span className="ml-2 text-lg font-medium text-white/80">{daysUntil(next.at) === 1 ? 'día' : 'días'}</span></p>
                  <h2 className="mt-2 text-xl font-bold">{next.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
                    <span className="flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden />{next.destination}</span>
                    <span>{next.kind === 'HOSPEDAJE' ? formatDate(next.at, tr.idioma) : formatShort(next.at, tr.idioma)}</span>
                    <span>{next.detail}</span>
                  </p>
                  {next.meetingPoint && <p className="mt-2 line-clamp-1 text-xs text-white/70">{tr("Punto de encuentro:", "Meeting point:")} {next.meetingPoint}</p>}
                </div>
              </div>
            </Link>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col justify-between rounded-xl2 bg-gradient-to-br from-selva-800 to-selva-950 p-6 text-white shadow-tarjeta">
              <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{tr("Sin planes próximos", "No upcoming plans")}</span>
              <div>
                <h2 className="text-2xl font-bold">{tr("¿Qué tal un fin de semana en tierra caliente?", "How about a weekend in warm country?")}</h2>
                <p className="mt-1 text-sm text-white/80">{tr("Cascadas, trapiches y fincas a menos de dos horas de Bogotá.", "Waterfalls, sugarcane mills and country estates less than two hours from Bogotá.")}</p>
                <Link href="/experiencias" className="btn-primary mt-4">{tr("Buscar experiencias", "Find experiences")}</Link>
              </div>
            </div>
          )}
        </div>
        <Panel className="lg:col-span-7">
          <TrendBars title={tr("Lo que has invertido en viajes", "What you have spent on trips")} series={d.series} metrics={[{ key: 'experiencias', label: tr("Experiencias", "Experiences") }, { key: 'hospedaje', label: tr("Hospedaje", "Lodging") }]} subtitle={tr("Pagos aprobados", "Approved payments")} />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tr("Experiencias vividas", "Experiences enjoyed")} value={thousands(k.experiencesDone)} icon={Mountain} hint={`${k.travelersHosted} cupos en total`} href="/cuenta/reservas" />
        <Kpi label={tr("Noches de descanso", "Nights of rest")} value={thousands(k.nightsStayed)} icon={Moon} hint={tr("En hoteles del directorio", "At hotels in the directory")} href="/cuenta/hospedajes" />
        <Kpi label={tr("Municipios visitados", "Towns visited")} value={`${k.placesVisited}/3`} icon={MapPin} hint={k.places.length ? k.places.join(', ') : tr("Villeta, Sasaima y La Vega te esperan", "Villeta, Sasaima and La Vega are waiting for you")} />
        <Kpi label={tr("Invertido en 12 meses", "Spent in 12 months")} value={fullCOP(k.spentCop12m)} icon={Wallet} hint={tr(`${k.favorites} favoritos · ${k.reviewsWritten} reseñas escritas`, `${k.favorites} favorites · ${k.reviewsWritten} reviews written`)} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Tu agenda", "Your schedule")} subtitle={tr(`${k.upcoming} planes confirmados o por pagar`, `${k.upcoming} plans confirmed or awaiting payment`)} className="lg:col-span-7" action={<PanelLink href="/cuenta/reservas">{tr("Mis reservas", "My bookings")}</PanelLink>}>
          <ol className="relative space-y-4 border-l-2 border-dashed border-naranja-200 pl-6">
            {d.timeline.map((t) => (
              <li key={`${t.kind}${t.id}`} className="relative">
                <span className={`absolute -left-[33px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-white ${t.kind === 'HOSPEDAJE' ? 'bg-selva-600 text-white' : 'bg-naranja-500 text-tinta'}`}>
                  {t.kind === 'HOSPEDAJE' ? <BedDouble className="h-3.5 w-3.5" aria-hidden /> : <Mountain className="h-3.5 w-3.5" aria-hidden />}
                </span>
                <Link href={t.href} className="block rounded-xl p-2 -m-2 hover:bg-arena/60">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-selva-900">{t.title}</p>
                    <StatusDot status={t.status} />
                  </div>
                  <p className="text-xs text-pizarra">{t.kind === 'HOSPEDAJE' ? formatDate(t.at, tr.idioma) : formatShort(t.at, tr.idioma)} · {t.destination} · {t.detail} · {fullCOP(t.totalCop)}</p>
                </Link>
              </li>
            ))}
            {!d.timeline.length && <li className="text-sm text-pizarra">{tr("No tienes planes próximos.", "You have no upcoming plans.")}</li>}
          </ol>
          {k.pendingPayments > 0 && <p className="mt-4 rounded-xl bg-miel-100 px-3 py-2 text-xs text-[#5c4100]">{tr("Tienes", "You have")} {k.pendingPayments} {k.pendingPayments === 1 ? 'reserva' : 'reservas'} {tr("esperando pago: complétalo antes de que expire el cupo.", "awaiting payment: complete it before the spot expires.")}</p>}
        </Panel>
        <div className="grid min-w-0 gap-5 lg:col-span-5">
          <Panel title={tr("Cuéntanos cómo te fue", "Tell us how it went")} subtitle={tr("Tu reseña ayuda a otros viajeros", "Your review helps other travelers")}>
            <ul className="space-y-2.5">
              {d.toReview.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-xl border border-selva-900/8 p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-miel-100 text-[#7a5600]"><PenLine className="h-4 w-4" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-selva-900">{r.title}</p>
                    <p className="text-xs text-pizarra">{r.destination} · {formatDate(r.startsAt, tr.idioma)}</p>
                  </div>
                  <Link href="/cuenta/reservas" className="text-xs font-semibold text-naranja-700 hover:underline">{tr("Calificar", "Rate")}</Link>
                </li>
              ))}
              {!d.toReview.length && <li className="text-sm text-pizarra">{tr("No tienes reseñas pendientes. ¡Gracias!", "You have no pending reviews. Thank you!")}</li>}
            </ul>
          </Panel>
          <div className="grid grid-cols-2 gap-5">
            <Link href="/cuenta/mensajes" className="card flex flex-col gap-2 p-5 transition-shadow hover:shadow-suave">
              <MessagesSquare className="h-5 w-5 text-naranja-600" aria-hidden />
              <p className="text-2xl font-bold text-selva-900">{k.unreadMessages}</p>
              <p className="text-xs text-pizarra">{tr("mensajes sin leer de negocios", "unread messages from businesses")}</p>
            </Link>
            <Link href="/cuenta/favoritos" className="card flex flex-col gap-2 p-5 transition-shadow hover:shadow-suave">
              <Heart className="h-5 w-5 text-coral-500" aria-hidden />
              <p className="text-2xl font-bold text-selva-900">{k.favorites}</p>
              <p className="text-xs text-pizarra">{tr("lugares y planes guardados", "saved places and plans")}</p>
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-8" id="actividad">
          <ActividadMunicipio vista="viajero" base="/cuenta" modulo="/cuenta/pagos" municipio={municipio} />
          <Asistente pendientes={[
            { n: k.pendingPayments, texto: tr('Completar pagos pendientes', 'Complete pending payments'), href: '/cuenta/reservas' },
            { n: d.toReview.length, texto: tr('Calificar lo que viviste', 'Rate what you experienced'), href: '/cuenta/reservas' },
            { n: k.unreadMessages, texto: tr('Leer mensajes de negocios', 'Read business messages'), href: '/cuenta/mensajes' },
          ]} sinPendientes={tr('Nada pendiente: ¡a planear el próximo paseo!', 'Nothing pending: time to plan your next trip!')} alertas={[
            ...(k.pendingPayments > 0 ? [{ texto: tr(`${k.pendingPayments} ${k.pendingPayments === 1 ? 'reserva sin pagar' : 'reservas sin pagar'}`, `${k.pendingPayments} unpaid ${k.pendingPayments === 1 ? 'booking' : 'bookings'}`), detalle: tr('Si no la pagas, el cupo se libera.', 'If you don’t pay, the spot is released.'), href: '/cuenta/reservas' }] : []),
          ]} ideas={[
            { texto: tr('Mira las ofertas vigentes', 'See current offers'), href: '/ofertas' },
            { texto: tr('Consulta el calendario de fiestas', 'Check the festival calendar'), href: '/calendario-de-fiestas' },
            { texto: tr('Descubre los próximos eventos', 'Discover upcoming events'), href: '/eventos' },
          ]} />
        </div>
        <Panel title={tr("Te puede gustar", "You may like")} subtitle={tr("Lo más reservado que aún no has vivido", "The most booked plans you haven’t tried yet")} className="lg:col-span-4" action={<Sparkles className="h-4 w-4 text-naranja-600" aria-hidden />}>
          <ul className="space-y-3">
            {d.suggestions.map((s) => (
              <li key={s.slug}>
                <Link href={`/experiencias/${s.slug}`} className="group flex gap-3">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-arena">
                    {s.image && <Foto src={s.image.url} alt={s.image.alt} sizes="80px" className="transition-transform group-hover:scale-105" />}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-semibold text-selva-900 group-hover:underline">{s.title}</span>
                    <span className="block text-xs text-pizarra">{s.destination} · {formatDuration(s.durationMinutes)} {tr("· desde", "· from")} {fullCOP(s.priceCop)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
