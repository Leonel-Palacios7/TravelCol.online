import Link from 'next/link';
import { BadgeCheck, BedDouble, CalendarClock, Heart, MessagesSquare, Moon, Plus, Receipt, Star, Store } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import type { BusinessDashboard as Data } from '@/lib/dashboard-types';
import { formatDate } from '@/lib/format';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, thousands } from './format';
import { Avatar, DashHeader, HeroCard, Kpi, Panel, PanelLink, Stars, StatusDot } from './ui';
import { ActividadMunicipio, Asistente } from './modular';

const ymd = (s: string, idioma: 'es' | 'en') => formatDate(`${s}T12:00:00-05:00`, idioma);

export async function BusinessDashboard({ d, name, municipio }: { d: Data; name: string; municipio?: string }) {
  const tr = await getTr();
  const k = d.kpis;
  if (!d.businesses.length) {
    return (
      <>
        <DashHeader name={name} role={tr('Dueño de negocio', 'Business owner')} />
        <Panel>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-naranja-50 text-naranja-700"><Store className="h-7 w-7" aria-hidden /></span>
            <h2 className="text-lg font-semibold text-selva-900">{tr("Aún no tienes negocios registrados", "You haven’t registered any businesses yet")}</h2>
            <p className="max-w-md text-sm text-pizarra">{tr("Publica tu tienda, restaurante u hotel en el directorio de Villeta, Sasaima y La Vega y empieza a ver aquí tus visitas, mensajes y reservas.", "List your shop, restaurant or hotel in the Villeta, Sasaima and La Vega directory and start seeing your visits, messages and bookings here.")}</p>
            <Link href="/cuenta/negocios/nuevo" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />{tr("Registrar mi negocio", "Register my business")}</Link>
          </div>
        </Panel>
      </>
    );
  }
  return (
    <>
      <DashHeader
        name={name}
        role={tr('Dueño de negocio', 'Business owner')}
        figures={[
          ...(k.hasLodging ? [{ label: tr('Hospedaje · 30 días', 'Lodging · 30 days'), value: compactCOP(k.lodgingCop30d), delta: k.lodgingDelta }] : []),
          { label: tr('Negocios publicados', 'Listed businesses'), value: `${k.active}/${k.businesses}` },
        ]}
        actions={
          <>
            <Link href="/cuenta/negocios" className="btn-ghost">{tr("Administrar negocios", "Manage businesses")}</Link>
            <Link href="/cuenta/negocios/nuevo" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />{tr("Registrar negocio", "Register business")}</Link>
          </>
        }
      >
        {k.active} de {k.businesses} {tr("negocios publicados en el directorio. Aquí ves reservas de hospedaje, mensajes, reseñas y tus cuotas.", "businesses published in the directory. Here you see lodging bookings, messages, reviews and your invoices.")}
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          {k.hasLodging ? (
            <HeroCard
              label={tr("Ventas de hospedaje · 30 días", "Lodging sales · 30 days")}
              value={fullCOP(k.lodgingCop30d)}
              delta={k.lodgingDelta}
              hint={tr(`${k.stays30d} reservas confirmadas · ${k.nights30d} noches`, `${k.stays30d} confirmed bookings · ${k.nights30d} nights`)}
              footer={
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-[11px] text-white/70">{tr("Por recibir", "To receive")}</p>
                    <p className="text-lg font-bold">{compactCOP(k.pendingPayoutCop)}</p>
                    <p className="text-[11px] text-white/70">{k.pendingPayouts} {tr("reservas por transferir", "bookings to be transferred")}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-[11px] text-white/70">{tr("Recibido en 12 meses", "Received in 12 months")}</p>
                    <p className="text-lg font-bold">{compactCOP(k.receivedCop12m)}</p>
                    <p className="text-[11px] text-white/70">{tr("Neto, después de comisión y pasarela", "Net, after commission and gateway")}</p>
                  </div>
                </div>
              }
            >
              <AreaTrend points={d.series.daily} metric="hospedaje" color={BRAND.naranja400} tone="dark" height={90} />
              <p className="mt-1 text-[11px] text-white/60">{tr("Reservas diarias, últimos 30 días", "Daily bookings, last 30 days")}</p>
            </HeroCard>
          ) : (
            <HeroCard label={tr("Cuota mensual de tus planes", "Monthly fee for your plans")} value={fullCOP(k.monthlyFeesCop)} hint={`${k.active} negocios publicados`} />
          )}
        </div>
        <Panel className="lg:col-span-8">
          {k.hasLodging ? (
            <TrendBars title={tr("Ingresos por hospedaje", "Lodging income")} series={d.series} metrics={[{ key: 'hospedaje', label: tr("Hospedaje", "Lodging") }]} subtitle={tr("Valor de las reservas confirmadas en tus hoteles", "Value of confirmed bookings at your hotels")} />
          ) : (
            <TrendBars title={tr("Cuotas pagadas", "Invoices paid")} series={d.series} metrics={[{ key: 'cuotas', label: tr("Cuotas", "Invoices"), color: SERIES_COLORS[1] }]} subtitle={tr("Pagos de suscripción al directorio", "Directory subscription payments")} />
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {k.hasLodging ? (
          <Kpi label={tr("Noches vendidas · 30 días", "Nights sold · 30 days")} value={thousands(k.nights30d)} delta={k.nightsDelta} icon={Moon} hint={`${k.upcomingStays} llegadas próximas`} />
        ) : (
          <Kpi label={tr("Negocios publicados", "Published businesses")} value={`${k.active}/${k.businesses}`} icon={Store} href="/cuenta/negocios" />
        )}
        <Kpi label={tr("Calificación promedio", "Average rating")} value={k.ratingAvg === null ? '—' : String(k.ratingAvg).replace('.', ',')} icon={Star} hint={k.ratingAvg === null ? tr('Aún sin reseñas', 'No reviews yet') : <span className="flex items-center gap-1.5"><Stars value={k.ratingAvg} size="xs" />{k.ratingCount} {tr("reseñas", "reviews")}</span>} />
        <Kpi label={tr("Mensajes sin leer", "Unread messages")} value={k.unreadConversations} icon={MessagesSquare} hint={tr(`${k.conversations} conversaciones con viajeros`, `${k.conversations} conversations with travelers`)} href="/cuenta/mensajes" />
        <Kpi label={tr("Guardado en favoritos", "Saved to favorites")} value={thousands(k.favorites)} icon={Heart} hint={tr("Viajeros que siguen tus negocios", "Travelers following your businesses")} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Tus negocios", "Your businesses")} className="lg:col-span-8" action={<PanelLink href="/cuenta/negocios">{tr("Administrar", "Manage")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.businesses.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar name={b.name.replace(/^(Hotel|Tienda|Droguería|Panadería|Restaurante|Café|Supermercado|Licorera|Ferretería)\s+/, '')} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-selva-900">
                    <Link href={`/negocios/${b.slug}`} className="truncate hover:underline">{b.name}</Link>
                    {b.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-selva-600" aria-label={tr("Verificado", "Verified")} />}
                  </p>
                  <p className="truncate text-xs text-pizarra">{b.category} · {b.destination} {tr("· Plan", "· Plan")} {b.plan.name}{b.paidThrough && b.status === 'ACTIVE' ? ` · al día hasta ${formatDate(b.paidThrough, tr.idioma)}` : ''}</p>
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
          <Panel title={tr("Próxima cuota", "Next invoice")}>
            {d.nextInvoice ? (
              <div className={`rounded-2xl p-4 ${d.nextInvoice.status === 'OVERDUE' ? 'bg-coral-100' : 'bg-miel-100'}`}>
                <p className="text-xs text-pizarra">{d.nextInvoice.business} · {d.nextInvoice.code}</p>
                <p className="mt-1 text-2xl font-bold text-selva-900">{fullCOP(d.nextInvoice.amountCop)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-selva-900"><CalendarClock className="h-4 w-4" aria-hidden />{d.nextInvoice.status === 'OVERDUE' ? 'Vencida desde' : tr("Vence el", "Due on")} {formatDate(d.nextInvoice.dueAt, tr.idioma)}</p>
                <Link href="/cuenta/negocios" className="btn-primary mt-3 w-full justify-center">{tr("Pagar cuota", "Pay invoice")}</Link>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-selva-900"><StatusDot status="PAID" label={tr("Estás al día con todas tus cuotas", "You are up to date with all your invoices")} /></p>
            )}
            <p className="mt-3 text-xs text-pizarra">{tr("Pagas", "You pay")} {fullCOP(k.monthlyFeesCop)} {tr("al mes por tus planes.", "per month for your plans.")}</p>
          </Panel>
          {k.hasLodging && (
            <Panel title={tr("Ocupación", "Occupancy")} subtitle={tr("Próximos 30 días", "Next 30 days")}>
              <div className="flex items-center gap-4">
                <Ring value={k.occupancy30d} label={tr("ocupado", "occupied")} size={104} />
                <p className="text-sm text-pizarra"><span className="block text-2xl font-bold text-selva-900">{k.upcomingStays}</span>{tr("llegadas confirmadas", "confirmed arrivals")}</p>
              </div>
            </Panel>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {k.hasLodging && (
          <Panel title={tr("Próximas llegadas", "Upcoming arrivals")} subtitle={tr("Huéspedes confirmados", "Confirmed guests")} className="lg:col-span-7">
            <ul className="divide-y divide-selva-900/5">
              {d.upcoming.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={u.guest} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-selva-900">{u.guest}</p>
                    <p className="truncate text-xs text-pizarra">{u.businessName} · {u.roomName} · {u.guests} {tr("huéspedes", "guests")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-selva-900">{ymd(u.checkIn, tr.idioma)} → {ymd(u.checkOut, tr.idioma)}</p>
                    <p className="text-[11px] text-pizarra">{u.nights} {u.nights === 1 ? 'noche' : 'noches'} · {fullCOP(u.totalCop)}</p>
                  </div>
                </li>
              ))}
              {!d.upcoming.length && <li className="py-6 text-center text-sm text-pizarra">{tr("No hay llegadas próximas.", "No upcoming arrivals.")}</li>}
            </ul>
          </Panel>
        )}
        <Panel title={tr("Reseñas recientes", "Recent reviews")} className={k.hasLodging ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <ul className="space-y-3">
            {d.reviews.map((r) => (
              <li key={r.id} className="rounded-xl bg-arena/50 p-3">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-selva-900">{r.author}</span><Stars value={r.rating} size="xs" /></div>
                <p className="mt-1 line-clamp-2 text-xs text-pizarra">“{r.comment}”</p>
                <p className="mt-1 truncate text-[11px] text-pizarra/80">{r.business} · {formatDate(r.createdAt, tr.idioma)}</p>
              </li>
            ))}
            {!d.reviews.length && <li className="text-sm text-pizarra">{tr("Todavía no hay reseñas.", "No reviews yet.")}</li>}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12" id="actividad">
        <div className="min-w-0 lg:col-span-8"><ActividadMunicipio vista="negocio" base="/cuenta/panel-negocios" modulo="/cuenta/negocios/cobros" municipio={municipio} /></div>
        <div className="min-w-0 lg:col-span-4">
          <Asistente pendientes={[
            { n: k.unreadConversations, texto: tr('Responder mensajes de viajeros', 'Reply to traveler messages'), href: '/cuenta/mensajes' },
            { n: d.nextInvoice && d.nextInvoice.status !== 'PAID' ? 1 : 0, texto: tr('Pagar la próxima cuota', 'Pay the next invoice'), href: '/cuenta/negocios' },
            { n: k.upcomingStays, texto: tr('Preparar llegadas de huéspedes', 'Prepare guest arrivals'), href: '/cuenta/negocios' },
            { n: d.businesses.filter((b) => !b.verified).length, texto: tr('Conseguir el sello Verificado', 'Get the Verified badge'), href: '/cuenta/negocios' },
          ]} alertas={[
            ...(d.nextInvoice?.status === 'OVERDUE' ? [{ texto: tr(`Cuota vencida de ${d.nextInvoice.business}`, `Overdue invoice for ${d.nextInvoice.business}`), detalle: tr('Tras 5 días de gracia el negocio deja de verse.', 'After 5 grace days the business is hidden.'), href: '/cuenta/negocios/cobros' }] : []),
            ...d.businesses.filter((b) => b.status === 'SUSPENDED').map((b) => ({ texto: tr(`${b.name} está desactivado`, `${b.name} is deactivated`), detalle: tr('Ponte al día para volver al directorio.', 'Catch up to return to the directory.'), href: `/cuenta/negocios/${b.id}` })),
          ]} ideas={[
            ...(d.businesses.some((b) => b.plan.priceCop === 0) ? [{ texto: tr('Pasa a Destacado por $29.900', 'Upgrade to Featured for $29,900'), detalle: tr('Sales antes, 15 fotos y estadísticas de visitas.', 'Show up first, 15 photos and visit stats.'), href: '/para-negocios#planes' }] : []),
            { texto: tr('Publica un evento de tu negocio', 'Publish an event for your business'), detalle: tr('Gratis en la agenda del municipio.', 'Free in the town calendar.'), href: '/cuenta/eventos' },
            { texto: tr('Sube fotos nuevas', 'Upload new photos'), href: '/cuenta/negocios' },
          ]} />
        </div>
      </div>

      <Panel title={tr("Historial de cuotas", "Invoice history")} subtitle={tr("Suscripción al directorio", "Directory subscription")} className="mt-5" action={<Receipt className="h-4 w-4 text-pizarra" aria-hidden />}>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="text-[11px] tracking-wide text-pizarra uppercase">
                <th className="px-2 pb-2 font-semibold">{tr("Negocio", "Business")}</th>
                <th className="px-2 pb-2 font-semibold">{tr("Periodo", "Period")}</th>
                <th className="px-2 pb-2 font-semibold">{tr("Estado", "Status")}</th>
                <th className="px-2 pb-2 text-right font-semibold">{tr("Valor", "Amount")}</th>
              </tr>
            </thead>
            <tbody>
              {d.invoices.map((i) => (
                <tr key={i.id} className="border-t border-selva-900/5">
                  <td className="px-2 py-2.5"><p className="font-semibold text-selva-900">{i.business}</p><p className="text-xs text-pizarra">{i.code} {tr("· Plan", "· Plan")} {i.plan}</p></td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-pizarra">{formatDate(i.periodStart, tr.idioma)} – {formatDate(i.periodEnd, tr.idioma)}</td>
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
