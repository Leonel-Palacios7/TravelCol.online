import Link from 'next/link';
import { BedDouble, Compass, Heart, MapPin, MessagesSquare, Moon, Mountain, PenLine, Sparkles, Wallet } from 'lucide-react';
import type { TravelerDashboard as Data } from '@/lib/dashboard-types';
import { formatDate, formatDuration, formatShort } from '@/lib/format';
import { Foto } from '@/components/ui/Foto';
import { TrendBars } from './charts';
import { fullCOP, thousands } from './format';
import { DashHeader, Kpi, MoneyTable, Panel, PanelLink, StatusDot } from './ui';

function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function TravelerDashboard({ d, name }: { d: Data; name: string }) {
  const k = d.kpis;
  const next = d.next;
  return (
    <>
      <DashHeader
        name={name}
        role="Viajero"
        period="Tu actividad"
        actions={
          <>
            <Link href="/negocios" className="btn-ghost">Directorio</Link>
            <Link href="/experiencias" className="btn-primary"><Compass className="h-4 w-4" aria-hidden />Explorar experiencias</Link>
          </>
        }
      >
        Tus próximos planes en Villeta, Sasaima y La Vega, lo que has vivido y lo que tienes pendiente.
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
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">Tu próximo plan</span>
                  <span className="rounded-full bg-naranja-500 px-3 py-1 text-xs font-bold text-tinta">{next.kind === 'HOSPEDAJE' ? 'Hospedaje' : 'Experiencia'}</span>
                </div>
                <div>
                  <p className="text-5xl font-bold tracking-tight tabular-nums">{daysUntil(next.at)}<span className="ml-2 text-lg font-medium text-white/80">{daysUntil(next.at) === 1 ? 'día' : 'días'}</span></p>
                  <h2 className="mt-2 text-xl font-bold">{next.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
                    <span className="flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden />{next.destination}</span>
                    <span>{next.kind === 'HOSPEDAJE' ? formatDate(next.at) : formatShort(next.at)}</span>
                    <span>{next.detail}</span>
                  </p>
                  {next.meetingPoint && <p className="mt-2 line-clamp-1 text-xs text-white/70">Punto de encuentro: {next.meetingPoint}</p>}
                </div>
              </div>
            </Link>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col justify-between rounded-xl2 bg-gradient-to-br from-selva-800 to-selva-950 p-6 text-white shadow-tarjeta">
              <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Sin planes próximos</span>
              <div>
                <h2 className="text-2xl font-bold">¿Qué tal un fin de semana en tierra caliente?</h2>
                <p className="mt-1 text-sm text-white/80">Cascadas, trapiches y fincas a menos de dos horas de Bogotá.</p>
                <Link href="/experiencias" className="btn-primary mt-4">Buscar experiencias</Link>
              </div>
            </div>
          )}
        </div>
        <Panel className="lg:col-span-7">
          <TrendBars title="Lo que has invertido en viajes" series={d.series} metrics={[{ key: 'experiencias', label: 'Experiencias' }, { key: 'hospedaje', label: 'Hospedaje' }]} subtitle="Pagos aprobados" />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Experiencias vividas" value={thousands(k.experiencesDone)} icon={Mountain} hint={`${k.travelersHosted} cupos en total`} href="/cuenta/reservas" />
        <Kpi label="Noches de descanso" value={thousands(k.nightsStayed)} icon={Moon} hint="En hoteles del directorio" href="/cuenta/hospedajes" />
        <Kpi label="Municipios visitados" value={`${k.placesVisited}/3`} icon={MapPin} hint={k.places.length ? k.places.join(', ') : 'Villeta, Sasaima y La Vega te esperan'} />
        <Kpi label="Invertido en 12 meses" value={fullCOP(k.spentCop12m)} icon={Wallet} hint={`${k.favorites} favoritos · ${k.reviewsWritten} reseñas escritas`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title="Tu agenda" subtitle={`${k.upcoming} planes confirmados o por pagar`} className="lg:col-span-7" action={<PanelLink href="/cuenta/reservas">Mis reservas</PanelLink>}>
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
                  <p className="text-xs text-pizarra">{t.kind === 'HOSPEDAJE' ? formatDate(t.at) : formatShort(t.at)} · {t.destination} · {t.detail} · {fullCOP(t.totalCop)}</p>
                </Link>
              </li>
            ))}
            {!d.timeline.length && <li className="text-sm text-pizarra">No tienes planes próximos.</li>}
          </ol>
          {k.pendingPayments > 0 && <p className="mt-4 rounded-xl bg-miel-100 px-3 py-2 text-xs text-[#5c4100]">Tienes {k.pendingPayments} {k.pendingPayments === 1 ? 'reserva' : 'reservas'} esperando pago: complétalo antes de que expire el cupo.</p>}
        </Panel>
        <div className="grid min-w-0 gap-5 lg:col-span-5">
          <Panel title="Cuéntanos cómo te fue" subtitle="Tu reseña ayuda a otros viajeros">
            <ul className="space-y-2.5">
              {d.toReview.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-xl border border-selva-900/8 p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-miel-100 text-[#7a5600]"><PenLine className="h-4 w-4" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-selva-900">{r.title}</p>
                    <p className="text-xs text-pizarra">{r.destination} · {formatDate(r.startsAt)}</p>
                  </div>
                  <Link href="/cuenta/reservas" className="text-xs font-semibold text-naranja-700 hover:underline">Calificar</Link>
                </li>
              ))}
              {!d.toReview.length && <li className="text-sm text-pizarra">No tienes reseñas pendientes. ¡Gracias!</li>}
            </ul>
          </Panel>
          <div className="grid grid-cols-2 gap-5">
            <Link href="/cuenta/mensajes" className="card flex flex-col gap-2 p-5 transition-shadow hover:shadow-suave">
              <MessagesSquare className="h-5 w-5 text-naranja-600" aria-hidden />
              <p className="text-2xl font-bold text-selva-900">{k.unreadMessages}</p>
              <p className="text-xs text-pizarra">mensajes sin leer de negocios</p>
            </Link>
            <Link href="/cuenta/favoritos" className="card flex flex-col gap-2 p-5 transition-shadow hover:shadow-suave">
              <Heart className="h-5 w-5 text-coral-500" aria-hidden />
              <p className="text-2xl font-bold text-selva-900">{k.favorites}</p>
              <p className="text-xs text-pizarra">lugares y planes guardados</p>
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title="Historial de pagos" subtitle="Experiencias y hospedajes" className="lg:col-span-8">
          <MoneyTable rows={d.payments} whoLabel="Compra" empty="Aún no has hecho pagos." />
        </Panel>
        <Panel title="Te puede gustar" subtitle="Lo más reservado que aún no has vivido" className="lg:col-span-4" action={<Sparkles className="h-4 w-4 text-naranja-600" aria-hidden />}>
          <ul className="space-y-3">
            {d.suggestions.map((s) => (
              <li key={s.slug}>
                <Link href={`/experiencias/${s.slug}`} className="group flex gap-3">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-arena">
                    {s.image && <Foto src={s.image.url} alt={s.image.alt} sizes="80px" className="transition-transform group-hover:scale-105" />}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-semibold text-selva-900 group-hover:underline">{s.title}</span>
                    <span className="block text-xs text-pizarra">{s.destination} · {formatDuration(s.durationMinutes)} · desde {fullCOP(s.priceCop)}</span>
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
