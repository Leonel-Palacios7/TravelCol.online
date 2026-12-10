import Link from 'next/link';
import { BadgeCheck, BedDouble, CalendarClock, Heart, MessagesSquare, Moon, Plus, Receipt, Star, Store } from 'lucide-react';
import type { BusinessDashboard as Data } from '@/lib/dashboard-types';
import { formatDate } from '@/lib/format';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, thousands } from './format';
import { Avatar, DashHeader, HeroCard, Kpi, Panel, PanelLink, Stars, StatusDot } from './ui';

import { getT, getIdioma } from '@/lib/i18n/server';
import type { Idioma } from '@/lib/i18n/core';
const ymd = (s: string, idioma: Idioma) => formatDate(`${s}T12:00:00-05:00`, idioma);

export async function BusinessDashboard({ d, name }: { d: Data; name: string }) {
  const idioma = await getIdioma();
  const t = await getT();
  const k = d.kpis;
  if (!d.businesses.length) {
    return (
      <>
        <DashHeader name={name} role="Dueño de negocio" />
        <Panel>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-naranja-50 text-naranja-700"><Store className="h-7 w-7" aria-hidden /></span>
            <h2 className="text-lg font-semibold text-selva-900">{t('Aún no tienes negocios registrados')}</h2>
            <p className="max-w-md text-sm text-pizarra">{t('Publica tu tienda, restaurante u hotel en el directorio de Villeta, Sasaima y La Vega y empieza a ver aquí tus visitas, mensajes y reservas.')}</p>
            <Link href="/cuenta/negocios/nuevo" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Registrar mi negocio</Link>
          </div>
        </Panel>
      </>
    );
  }
  return (
    <>
      <DashHeader
        name={name}
        role="Dueño de negocio"
        actions={
          <>
            <Link href="/cuenta/negocios" className="btn-ghost">Administrar negocios</Link>
            <Link href="/cuenta/negocios/nuevo" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Registrar negocio</Link>
          </>
        }
      >
        {k.active} de {k.businesses} negocios publicados en el directorio. Aquí ves reservas de hospedaje, mensajes, reseñas y tus cuotas.
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          {k.hasLodging ? (
            <HeroCard
              label={t('Ventas de hospedaje · 30 días')}
              value={fullCOP(k.lodgingCop30d)}
              delta={k.lodgingDelta}
              hint={t('{p0} reservas confirmadas · {p1} noches', { p0: k.stays30d, p1: k.nights30d })}
              footer={
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-[11px] text-white/70">Por recibir</p>
                    <p className="text-lg font-bold">{compactCOP(k.pendingPayoutCop)}</p>
                    <p className="text-[11px] text-white/70">{k.pendingPayouts} {t('reservas por transferir')}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-[11px] text-white/70">{t('Recibido en 12 meses')}</p>
                    <p className="text-lg font-bold">{compactCOP(k.receivedCop12m)}</p>
                    <p className="text-[11px] text-white/70">{t('Sin comisión de TravelCol')}</p>
                  </div>
                </div>
              }
            >
              <AreaTrend points={d.series.daily} metric="hospedaje" color={BRAND.naranja400} tone="dark" height={90} />
              <p className="mt-1 text-[11px] text-white/60">{t('Reservas diarias, últimos 30 días')}</p>
            </HeroCard>
          ) : (
            <HeroCard label={t('Cuota mensual de tus planes')} value={fullCOP(k.monthlyFeesCop)} hint={t('{p0} negocios publicados', { p0: k.active })} />
          )}
        </div>
        <Panel className="lg:col-span-8">
          {k.hasLodging ? (
            <TrendBars title={t('Ingresos por hospedaje')} series={d.series} metrics={[{ key: 'hospedaje', label: 'Hospedaje' }]} subtitle={t('Valor de las reservas confirmadas en tus hoteles')} />
          ) : (
            <TrendBars title={t('Cuotas pagadas')} series={d.series} metrics={[{ key: 'cuotas', label: 'Cuotas', color: SERIES_COLORS[1] }]} subtitle={t('Pagos de suscripción al directorio')} />
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {k.hasLodging ? (
          <Kpi label={t('Noches vendidas · 30 días')} value={thousands(k.nights30d)} delta={k.nightsDelta} icon={Moon} hint={t('{p0} llegadas próximas', { p0: k.upcomingStays })} />
        ) : (
          <Kpi label={t('Negocios publicados')} value={`${k.active}/${k.businesses}`} icon={Store} href="/cuenta/negocios" />
        )}
        <Kpi label={t('Calificación promedio')} value={k.ratingAvg === null ? '—' : String(k.ratingAvg).replace('.', ',')} icon={Star} hint={k.ratingAvg === null ? 'Aún sin reseñas' : <span className="flex items-center gap-1.5"><Stars value={k.ratingAvg} size="xs" />{k.ratingCount} {t('reseñas')}</span>} />
        <Kpi label={t('Mensajes sin leer')} value={k.unreadConversations} icon={MessagesSquare} hint={t('{p0} conversaciones con viajeros', { p0: k.conversations })} href="/cuenta/mensajes" />
        <Kpi label={t('Guardado en favoritos')} value={thousands(k.favorites)} icon={Heart} hint={t('Viajeros que siguen tus negocios')} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Tus negocios')} className="lg:col-span-8" action={<PanelLink href="/cuenta/negocios">Administrar</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.businesses.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar name={b.name.replace(/^(Hotel|Tienda|Droguería|Panadería|Restaurante|Café|Supermercado|Licorera|Ferretería)\s+/, '')} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-selva-900">
                    <Link href={`/negocios/${b.slug}`} className="truncate hover:underline">{b.name}</Link>
                    {b.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-selva-600" aria-label={t('Verificado')} />}
                  </p>
                  <p className="truncate text-xs text-pizarra">{b.category} · {b.destination} · Plan {b.plan.name}{b.paidThrough && b.status === 'ACTIVE' ? ` · al día hasta ${formatDate(b.paidThrough, idioma)}` : ''}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-pizarra">
                  {b.ratingCount > 0 && <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-miel-500 text-miel-500" aria-hidden />{b.ratingAvg.toFixed(1).replace('.', ',')}</span>}
                  <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" aria-hidden />{b.favorites}</span>
                  {b.rooms > 0 && <Link href={`/cuenta/negocios/${b.id}/hospedaje`} className="flex items-center gap-1 hover:text-selva-900"><BedDouble className="h-3.5 w-3.5" aria-hidden />{b.rooms}</Link>}
                </div>
                <StatusDot status={b.status} />
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid min-w-0 gap-5 lg:col-span-4">
          <Panel title={t('Próxima cuota')}>
            {d.nextInvoice ? (
              <div className={`rounded-2xl p-4 ${d.nextInvoice.status === 'OVERDUE' ? 'bg-coral-100' : 'bg-miel-100'}`}>
                <p className="text-xs text-pizarra">{d.nextInvoice.business} · {d.nextInvoice.code}</p>
                <p className="mt-1 text-2xl font-bold text-selva-900">{fullCOP(d.nextInvoice.amountCop)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-selva-900"><CalendarClock className="h-4 w-4" aria-hidden />{d.nextInvoice.status === 'OVERDUE' ? t('Vencida desde') : t('Vence el')} {formatDate(d.nextInvoice.dueAt, idioma)}</p>
                <Link href="/cuenta/negocios" className="btn-primary mt-3 w-full justify-center">{t('Pagar cuota')}</Link>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-selva-900"><StatusDot status="PAID" label={t('Estás al día con todas tus cuotas')} /></p>
            )}
            <p className="mt-3 text-xs text-pizarra">{t('Pagas')} {fullCOP(k.monthlyFeesCop)} {t('al mes por tus planes.')}</p>
          </Panel>
          {k.hasLodging && (
            <Panel title={t('Ocupación')} subtitle={t('Próximos 30 días')}>
              <div className="flex items-center gap-4">
                <Ring value={k.occupancy30d} label="ocupado" size={104} />
                <p className="text-sm text-pizarra"><span className="block text-2xl font-bold text-selva-900">{k.upcomingStays}</span>llegadas confirmadas</p>
              </div>
            </Panel>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {k.hasLodging && (
          <Panel title={t('Próximas llegadas')} subtitle={t('Huéspedes confirmados')} className="lg:col-span-7">
            <ul className="divide-y divide-selva-900/5">
              {d.upcoming.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={u.guest} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-selva-900">{u.guest}</p>
                    <p className="truncate text-xs text-pizarra">{u.businessName} · {u.roomName} · {u.guests} {t('huéspedes')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-selva-900">{ymd(u.checkIn, idioma)} → {ymd(u.checkOut, idioma)}</p>
                    <p className="text-[11px] text-pizarra">{u.nights} {t(u.nights === 1 ? 'noche' : 'noches')} · {fullCOP(u.totalCop)}</p>
                  </div>
                </li>
              ))}
              {!d.upcoming.length && <li className="py-6 text-center text-sm text-pizarra">{t('No hay llegadas próximas.')}</li>}
            </ul>
          </Panel>
        )}
        <Panel title={t('Reseñas recientes')} className={k.hasLodging ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <ul className="space-y-3">
            {d.reviews.map((r) => (
              <li key={r.id} className="rounded-xl bg-arena/50 p-3">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-selva-900">{r.author}</span><Stars value={r.rating} size="xs" /></div>
                <p className="mt-1 line-clamp-2 text-xs text-pizarra">“{r.comment}”</p>
                <p className="mt-1 truncate text-[11px] text-pizarra/80">{r.business} · {formatDate(r.createdAt, idioma)}</p>
              </li>
            ))}
            {!d.reviews.length && <li className="text-sm text-pizarra">{t('Todavía no hay reseñas.')}</li>}
          </ul>
        </Panel>
      </div>

      <Panel title={t('Historial de cuotas')} subtitle={t('Suscripción al directorio')} className="mt-5" action={<Receipt className="h-4 w-4 text-pizarra" aria-hidden />}>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="text-[11px] tracking-wide text-pizarra uppercase">
                <th className="px-2 pb-2 font-semibold">{t('Negocio')}</th>
                <th className="px-2 pb-2 font-semibold">{t('Periodo')}</th>
                <th className="px-2 pb-2 font-semibold">{t('Estado')}</th>
                <th className="px-2 pb-2 text-right font-semibold">{t('Valor')}</th>
              </tr>
            </thead>
            <tbody>
              {d.invoices.map((i) => (
                <tr key={i.id} className="border-t border-selva-900/5">
                  <td className="px-2 py-2.5"><p className="font-semibold text-selva-900">{i.business}</p><p className="text-xs text-pizarra">{i.code} · Plan {i.plan}</p></td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-pizarra">{formatDate(i.periodStart, idioma)} – {formatDate(i.periodEnd, idioma)}</td>
                  <td className="px-2 py-2.5"><StatusDot status={i.status} /></td>
                  <td className="px-2 py-2.5 text-right font-bold tabular-nums">{fullCOP(i.amountCop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
