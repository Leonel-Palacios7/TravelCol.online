import Link from 'next/link';
import { CalendarCheck, Plus, ShieldAlert, Star, Users } from 'lucide-react';
import { LABELS, type ServiceStatus } from '@travelcol/contracts';
import type { ProviderDashboard as Data, SeriesSet } from '@/lib/dashboard-types';
import { formatDate, formatShort } from '@/lib/format';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, thousands } from './format';
import { Avatar, AvatarStack, DashHeader, HeroCard, Kpi, MoneyTable, Panel, PanelLink, RankList, Stars, StatusDot } from './ui';

import { getT, getIdioma } from '@/lib/i18n/server';
/** Ventas = neto para el proveedor + comisión de TravelCol (se apilan porque suman). */
function withCommission(s: SeriesSet): SeriesSet {
  const map = (pts: SeriesSet['monthly']) => pts.map((p) => ({ ...p, values: { neto: p.values.neto ?? 0, comision: (p.values.ventas ?? 0) - (p.values.neto ?? 0) } }));
  return { monthly: map(s.monthly), weekly: map(s.weekly), daily: map(s.daily) };
}

export async function ProviderDashboard({ d, name }: { d: Data; name: string }) {
  const idioma = await getIdioma();
  const t = await getT();
  const k = d.kpis;
  const totalReviews = d.ratingDistribution.reduce((a, r) => a + r.count, 0);
  return (
    <>
      <DashHeader
        name={name}
        role={d.provider.businessName}
        actions={
          <>
            <Link href={`/operadores/${d.provider.slug}`} className="btn-ghost">{t('Ver perfil público')}</Link>
            <Link href="/proveedor/servicios/nueva" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />{t('Nueva experiencia')}</Link>
          </>
        }
      >
        {t('Tus ventas, tus próximas salidas y lo que opinan los viajeros. Montos en pesos colombianos.')}
      </DashHeader>

      {!d.provider.rntVerified && (
        <div className="mb-5 flex gap-3 rounded-xl2 bg-miel-100 p-4 text-sm text-[#5c4100]">
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
          <p>{t('Tu RNT aún no está verificado. Súbelo en')} <Link href="/proveedor/documentos" className="font-semibold underline">Documentos</Link>{t(': es requisito para mantener tus experiencias publicadas.')}</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label={t('Tu ganancia neta · 30 días')}
            value={fullCOP(k.netCop30d)}
            delta={k.netDelta}
            hint={t('Ventas brutas {p0}, después de la comisión de TravelCol', { p0: compactCOP(k.grossCop30d) })}
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Link href="/proveedor/finanzas" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{t('Por liquidar')}</p>
                  <p className="text-lg font-bold">{compactCOP(k.pendingSettlementCop)}</p>
                  <p className="text-[11px] text-white/70">{t('Próximo corte mensual')}</p>
                </Link>
                <Link href="/proveedor/finanzas" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{t('Recibido en 12 meses')}</p>
                  <p className="text-lg font-bold">{compactCOP(k.paidOutCop12m)}</p>
                  <p className="text-[11px] text-white/70">Transferencias pagadas</p>
                </Link>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric="neto" color={BRAND.naranja400} tone="dark" height={90} />
            <p className="mt-1 text-[11px] text-white/60">{t('Ganancia diaria, últimos 30 días')}</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title={t('Ventas de tus experiencias')}
            series={withCommission(d.series)}
            metrics={[{ key: 'neto', label: t('Para ti (neto)') }, { key: 'comision', label: t('Comisión TravelCol'), color: SERIES_COLORS[2] }]}
            subtitle={t('Reservas pagadas, por fecha de confirmación')}
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t('Reservas 30 días')} value={thousands(k.bookings30d)} delta={k.bookingsDelta} icon={CalendarCheck} href="/proveedor/reservas" />
        <Kpi label={t('Viajeros atendidos')} value={thousands(k.travelers30d)} delta={k.travelersDelta} icon={Users} hint={t('Personas en reservas de los últimos 30 días')} />
        <Kpi label={t('Próximas salidas')} value={thousands(k.upcomingBookings)} icon={CalendarCheck} hint={t('{p0} viajeros confirmados', { p0: k.upcomingTravelers })} href="/proveedor/reservas" />
        <Kpi label={t('Calificación')} value={k.ratingAvg === null ? '—' : String(k.ratingAvg).replace('.', ',')} icon={Star} hint={k.ratingAvg === null ? 'Aún sin reseñas' : <span className="flex items-center gap-1.5"><Stars value={k.ratingAvg} size="xs" />{k.ratingCount} {t('reseñas')}</span>} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Próximas salidas')} subtitle={t('Reservas confirmadas')} className="lg:col-span-8" action={<PanelLink href="/proveedor/reservas">{t('Ver agenda')}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.upcoming.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={b.traveler} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{t(b.serviceTitle)}</p>
                  <p className="truncate text-xs text-pizarra">{b.traveler} · {b.code}</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-selva-900">{formatShort(b.startsAt, idioma)}</p>
                  <p className="text-[11px] text-pizarra">{b.participants} {b.participants === 1 ? 'persona' : 'personas'}</p>
                </div>
                <p className="w-24 text-right text-sm font-bold text-selva-900 tabular-nums">{fullCOP(b.totalCop)}</p>
              </li>
            ))}
            {!d.upcoming.length && <li className="py-6 text-center text-sm text-pizarra">{t('No tienes salidas confirmadas. Abre más cupos para recibir reservas.')}</li>}
          </ul>
          {d.upcoming.length > 0 && (
            <div className="mt-3 flex items-center gap-3 border-t border-selva-900/5 pt-3">
              <AvatarStack names={d.upcoming.map((u) => u.traveler)} total={k.upcomingTravelers} />
              <p className="text-xs text-pizarra">{t('viajeros confirmados en tus próximas salidas')}</p>
            </div>
          )}
        </Panel>
        <Panel title={t('Ocupación de cupos')} subtitle={t('Próximos 30 días')} className="lg:col-span-4" action={<PanelLink href="/proveedor/servicios">Cupos</PanelLink>}>
          <div className="flex items-center gap-5">
            <Ring value={k.occupancy30d} label="ocupado" />
            <div className="text-sm">
              <p className="text-2xl font-bold text-selva-900">{thousands(k.seatsOpen30d)}</p>
              <p className="text-xs text-pizarra">{t('cupos libres por vender')}</p>
            </div>
          </div>
          <h3 className="mt-5 mb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{t('Tus experiencias')}</h3>
          <ul className="space-y-1.5">
            {Object.entries(d.servicesByStatus).map(([s, n]) => (
              <li key={s} className="flex items-center justify-between text-sm"><StatusDot status={s === 'PUBLISHED' ? 'ACTIVE' : s === 'IN_REVIEW' ? 'PENDING' : s} label={LABELS.serviceStatus[s as ServiceStatus]} /><span className="font-semibold">{n}</span></li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Experiencias que más te dejan')} subtitle={t('Ganancia neta, últimos 90 días')} className="lg:col-span-5">
          <RankList items={d.topServices.map((ev) => ({ label: t(ev.title), value: ev.netCop, sub: `${ev.bookings} reservas · ${ev.travelers} viajeros${ev.rating ? ` · ★ ${String(ev.rating).replace('.', ',')}` : ''}` }))} />
        </Panel>
        <Panel title={t('Lo que dicen los viajeros')} className="lg:col-span-4">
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
        <Panel title={t('Liquidaciones')} className="lg:col-span-3" action={<PanelLink href="/proveedor/finanzas">Finanzas</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.settlements.map((s) => (
              <li key={s.id} className="py-2.5">
                <div className="flex items-center justify-between"><span className="text-sm font-semibold text-selva-900">Corte {formatDate(s.periodEnd, idioma)}</span></div>
                <div className="mt-0.5 flex items-center justify-between"><StatusDot status={s.status === 'PAID' ? 'PAID' : s.status} label={s.status === 'PAID' ? 'Pagada' : s.status === 'DRAFT' ? t('En preparación') : t('Anulada')} /><span className="text-sm font-bold tabular-nums">{compactCOP(s.netCop)}</span></div>
              </li>
            ))}
            {!d.settlements.length && <li className="py-2 text-sm text-pizarra">{t('Aún no hay liquidaciones.')}</li>}
          </ul>
        </Panel>
      </div>

      <Panel title={t('Historial de pagos')} subtitle={t('Cobros aprobados de tus reservas')} className="mt-5" action={<PanelLink href="/proveedor/reservas">{t('Reservas')}</PanelLink>}>
        <MoneyTable rows={d.recentPayments} whoLabel={t('Viajero')} />
      </Panel>
    </>
  );
}
