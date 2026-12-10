import Link from 'next/link';
import { CalendarCheck, Plus, ShieldAlert, Star, Users } from 'lucide-react';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { labelsFor, type ServiceStatus } from '@travelcol/contracts';
import type { ProviderDashboard as Data, SeriesSet } from '@/lib/dashboard-types';
import { formatDate, formatShort } from '@/lib/format';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, thousands } from './format';
import { Avatar, AvatarStack, DashHeader, HeroCard, Kpi, Panel, PanelLink, RankList, Stars, StatusDot } from './ui';
import { ActividadMunicipio, Asistente } from './modular';

/** Ventas = neto para el proveedor + comisión de TravelCol (se apilan porque suman). */
function withCommission(s: SeriesSet): SeriesSet {
  const map = (pts: SeriesSet['monthly']) => pts.map((p) => ({ ...p, values: { neto: p.values.neto ?? 0, comision: (p.values.ventas ?? 0) - (p.values.neto ?? 0) } }));
  return { monthly: map(s.monthly), weekly: map(s.weekly), daily: map(s.daily) };
}

export async function ProviderDashboard({ d, name, municipio }: { d: Data; name: string; municipio?: string }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const k = d.kpis;
  const totalReviews = d.ratingDistribution.reduce((a, r) => a + r.count, 0);
  return (
    <>
      <DashHeader
        name={name}
        role={d.provider.businessName}
        figures={[
          { label: tr('Neto · 30 días', 'Net · 30 days'), value: compactCOP(k.netCop30d), delta: k.netDelta },
          { label: tr('Reservas · 30 días', 'Bookings · 30 days'), value: thousands(k.bookings30d), delta: k.bookingsDelta },
        ]}
        actions={
          <>
            <Link href={`/operadores/${d.provider.slug}`} className="btn-ghost">{tr("Ver perfil público", "View public profile")}</Link>
            <Link href="/proveedor/servicios/nueva" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />{tr("Nueva experiencia", "New experience")}</Link>
          </>
        }
      >
        {tr("Tus ventas, tus próximas salidas y lo que opinan los viajeros. Montos en pesos colombianos.", "Your sales, your upcoming departures and what travelers think. Amounts in Colombian pesos.")}
      </DashHeader>

      {!d.provider.rntVerified && (
        <div className="mb-5 flex gap-3 rounded-xl2 bg-miel-100 p-4 text-sm text-[#5c4100]">
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
          <p>{tr("Tu RNT aún no está verificado. Súbelo en", "Your RNT is not verified yet. Upload it in")} <Link href="/proveedor/documentos" className="font-semibold underline">{tr("Documentos", "Documents")}</Link>{tr(": es requisito para mantener tus experiencias publicadas.", ": it is required to keep your experiences published.")}</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label={tr("Tu ganancia neta · 30 días", "Your net earnings · 30 days")}
            value={fullCOP(k.netCop30d)}
            delta={k.netDelta}
            hint={`Ventas brutas ${compactCOP(k.grossCop30d)}, después de la comisión de TravelCol`}
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Link href="/proveedor/finanzas" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{tr("Por liquidar", "Pending payout")}</p>
                  <p className="text-lg font-bold">{compactCOP(k.pendingSettlementCop)}</p>
                  <p className="text-[11px] text-white/70">{tr("Próximo corte mensual", "Next monthly cutoff")}</p>
                </Link>
                <Link href="/proveedor/finanzas" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{tr("Recibido en 12 meses", "Received in 12 months")}</p>
                  <p className="text-lg font-bold">{compactCOP(k.paidOutCop12m)}</p>
                  <p className="text-[11px] text-white/70">{tr("Transferencias pagadas", "Transfers paid")}</p>
                </Link>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric="neto" color={BRAND.naranja400} tone="dark" height={90} />
            <p className="mt-1 text-[11px] text-white/60">{tr("Ganancia diaria, últimos 30 días", "Daily earnings, last 30 days")}</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title={tr("Ventas de tus experiencias", "Sales of your experiences")}
            series={withCommission(d.series)}
            metrics={[{ key: 'neto', label: tr("Para ti (neto)", "For you (net)") }, { key: 'comision', label: tr("Comisión TravelCol", "TravelCol commission") , color: SERIES_COLORS[2] }]}
            subtitle={tr("Reservas pagadas, por fecha de confirmación", "Paid bookings, by confirmation date")}
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tr("Reservas 30 días", "Bookings · 30 days")} value={thousands(k.bookings30d)} delta={k.bookingsDelta} icon={CalendarCheck} href="/proveedor/reservas" />
        <Kpi label={tr("Viajeros atendidos", "Travelers served")} value={thousands(k.travelers30d)} delta={k.travelersDelta} icon={Users} hint={tr("Personas en reservas de los últimos 30 días", "People in bookings over the last 30 days")} />
        <Kpi label={tr("Próximas salidas", "Upcoming departures")} value={thousands(k.upcomingBookings)} icon={CalendarCheck} hint={`${k.upcomingTravelers} viajeros confirmados`} href="/proveedor/reservas" />
        <Kpi label={tr("Calificación", "Rating")} value={k.ratingAvg === null ? '—' : String(k.ratingAvg).replace('.', ',')} icon={Star} hint={k.ratingAvg === null ? tr('Aún sin reseñas', 'No reviews yet') : <span className="flex items-center gap-1.5"><Stars value={k.ratingAvg} size="xs" />{k.ratingCount} {tr("reseñas", "reviews")}</span>} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Próximas salidas", "Upcoming departures")} subtitle={tr("Reservas confirmadas", "Confirmed bookings")} className="lg:col-span-8" action={<PanelLink href="/proveedor/reservas">{tr("Ver agenda", "View schedule")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.upcoming.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={b.traveler} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{b.serviceTitle}</p>
                  <p className="truncate text-xs text-pizarra">{b.traveler} · {b.code}</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-selva-900">{formatShort(b.startsAt, tr.idioma)}</p>
                  <p className="text-[11px] text-pizarra">{b.participants} {b.participants === 1 ? 'persona' : 'personas'}</p>
                </div>
                <p className="w-24 text-right text-sm font-bold text-selva-900 tabular-nums">{fullCOP(b.totalCop)}</p>
              </li>
            ))}
            {!d.upcoming.length && <li className="py-6 text-center text-sm text-pizarra">{tr("No tienes salidas confirmadas. Abre más cupos para recibir reservas.", "You have no confirmed departures. Open more spots to receive bookings.")}</li>}
          </ul>
          {d.upcoming.length > 0 && (
            <div className="mt-3 flex items-center gap-3 border-t border-selva-900/5 pt-3">
              <AvatarStack names={d.upcoming.map((u) => u.traveler)} total={k.upcomingTravelers} />
              <p className="text-xs text-pizarra">{tr("viajeros confirmados en tus próximas salidas", "travelers confirmed for your upcoming departures")}</p>
            </div>
          )}
        </Panel>
        <Panel title={tr("Ocupación de cupos", "Spot occupancy")} subtitle={tr("Próximos 30 días", "Next 30 days")} className="lg:col-span-4" action={<PanelLink href="/proveedor/servicios">{tr("Cupos", "Spots")}</PanelLink>}>
          <div className="flex items-center gap-5">
            <Ring value={k.occupancy30d} label={tr("ocupado", "occupied")} />
            <div className="text-sm">
              <p className="text-2xl font-bold text-selva-900">{thousands(k.seatsOpen30d)}</p>
              <p className="text-xs text-pizarra">{tr("cupos libres por vender", "free spots to sell")}</p>
            </div>
          </div>
          <h3 className="mt-5 mb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{tr("Tus experiencias", "Your experiences")}</h3>
          <ul className="space-y-1.5">
            {Object.entries(d.servicesByStatus).map(([s, n]) => (
              <li key={s} className="flex items-center justify-between text-sm"><StatusDot status={s === 'PUBLISHED' ? 'ACTIVE' : s === 'IN_REVIEW' ? 'PENDING' : s} label={LBL.serviceStatus[s as ServiceStatus]} /><span className="font-semibold">{n}</span></li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Experiencias que más te dejan", "Your top-earning experiences")} subtitle={tr("Ganancia neta, últimos 90 días", "Net earnings, last 90 days")} className="lg:col-span-5">
          <RankList items={d.topServices.map((t) => ({ label: t.title, value: t.netCop, sub: `${tr(`${t.bookings} reservas · ${t.travelers} viajeros`, `${t.bookings} bookings · ${t.travelers} travelers`)}${t.rating ? ` · ★ ${String(t.rating).replace('.', ',')}` : ''}` }))} />
        </Panel>
        <Panel title={tr("Lo que dicen los viajeros", "What travelers say")} className="lg:col-span-4">
          <div className="space-y-1.5">
            {d.ratingDistribution.map((r) => (
              <div key={r.rating} className="flex items-center gap-2 text-xs">
                <span className="w-3 font-semibold text-selva-900">{r.rating}</span>
                <Star className="h-3 w-3 fill-miel-500 text-miel-500" aria-hidden />
                <div className="h-2 flex-1 rounded-full bg-arena"><div className="h-2 rounded-full bg-miel-500" style={{ width: `${totalReviews ? (r.count / totalReviews) * 100 : 0}%` }} /></div>
                <span className="w-6 text-right text-pizarra tabular-nums">{r.count}</span>
              </div>
            ))}
          </div>
          <ul className="mt-4 space-y-3">
            {d.reviews.map((r) => (
              <li key={r.id} className="rounded-xl bg-arena/50 p-3">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-selva-900">{r.author}</span><Stars value={r.rating} size="xs" /></div>
                <p className="mt-1 line-clamp-2 text-xs text-pizarra">“{r.comment}”</p>
                <p className="mt-1 truncate text-[11px] text-pizarra/80">{r.service}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={tr("Liquidaciones", "Payouts")} className="lg:col-span-3" action={<PanelLink href="/proveedor/finanzas">{tr("Finanzas", "Finances")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.settlements.map((s) => (
              <li key={s.id} className="py-2.5">
                <div className="flex items-center justify-between"><span className="text-sm font-semibold text-selva-900">{tr("Corte", "Cutoff")} {formatDate(s.periodEnd, tr.idioma)}</span></div>
                <div className="mt-0.5 flex items-center justify-between"><StatusDot status={s.status === 'PAID' ? 'PAID' : s.status} label={s.status === 'PAID' ? 'Pagada' : s.status === 'DRAFT' ? 'En preparación' : 'Anulada'} /><span className="text-sm font-bold tabular-nums">{compactCOP(s.netCop)}</span></div>
              </li>
            ))}
            {!d.settlements.length && <li className="py-2 text-sm text-pizarra">{tr("Aún no hay liquidaciones.", "No payouts yet.")}</li>}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12" id="actividad">
        <div className="min-w-0 lg:col-span-8"><ActividadMunicipio vista="proveedor" base="/proveedor" modulo="/proveedor/pagos" municipio={municipio} /></div>
        <div className="min-w-0 lg:col-span-4">
          <Asistente pendientes={[
            { n: k.upcomingBookings, texto: tr('Preparar próximas salidas', 'Prepare upcoming departures'), href: '/proveedor/reservas' },
            { n: (d.servicesByStatus.DRAFT ?? 0) + (d.servicesByStatus.CHANGES_REQUESTED ?? 0), texto: tr('Terminar experiencias en borrador', 'Finish draft experiences'), href: '/proveedor/servicios' },
            { n: d.provider.rntVerified ? 0 : 1, texto: tr('Verificar tu RNT', 'Verify your RNT'), href: '/proveedor/documentos' },
          ]} sinPendientes={tr('Todo listo: tus experiencias y reservas están al día.', 'All set: your experiences and bookings are up to date.')} alertas={[
            ...(d.provider.rntVerified ? [] : [{ texto: tr('Tu RNT no está verificado', 'Your RNT is not verified'), detalle: tr('Sin RNT verificado no puedes vender.', 'Without a verified RNT you can’t sell.'), href: '/proveedor/documentos' }]),
          ]} ideas={[
            { texto: tr('Crea una oferta para temporada baja', 'Create a low-season offer'), detalle: tr('Las ofertas salen en el inicio y en /ofertas.', 'Offers show on the home page and /ofertas.'), href: '/proveedor/servicios' },
            { texto: tr('Revisa tus ventas por municipio', 'Review your sales by town'), href: '/proveedor/pagos' },
          ]} />
        </div>
      </div>
    </>
  );
}
