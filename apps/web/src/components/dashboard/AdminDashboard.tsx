import Link from 'next/link';
import { getTr, getIdioma } from '@/lib/i18n/server';
import {
  BadgeCheck, BedDouble, BookOpen, CalendarCheck, ClipboardList, CreditCard, Flag, MessageSquare, Receipt, RotateCcw, ShoppingBag, TrendingUp, UserPlus,
} from 'lucide-react';
import { labelsFor, type UserRole } from '@travelcol/contracts';
import type { AdminDashboard as Data } from '@/lib/dashboard-types';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, pct, thousands } from './format';
import { DashHeader, HeroCard, Kpi, Panel, PanelLink, QueueTile, RankList, SplitBar, StatusDot } from './ui';
import { ActividadMunicipio, Asistente } from './modular';

export async function AdminDashboard({ d, name, municipio }: { d: Data; name: string; municipio?: string }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const k = d.kpis;
  const q = d.queues;
  const pendientes = q.applications + q.servicesInReview + q.bookingsAttention + q.refunds + q.tickets + q.verificationDocs + q.reports + q.businessesInReview + q.lodgingRefunds;
  const roles = Object.entries(d.usersByRole) as Array<[UserRole, number]>;
  const totalUsers = roles.reduce((a, [, n]) => a + n, 0);
  const newUsers = d.series.monthly.reduce((a, p) => a + (p.values.usuarios ?? 0), 0);
  return (
    <>
      <DashHeader
        name={name}
        role={tr("Administración", "Administration")}
        figures={[
          { label: tr('Ingresos de TravelCol · 30 días', 'TravelCol revenue · 30 days'), value: compactCOP(k.revenueCop30d), delta: k.revenueDelta },
          { label: tr('Vendido · 30 días', 'Sold · 30 days'), value: compactCOP(k.gmvCop30d), delta: k.gmvDelta },
        ]}
        actions={
          <>
            <Link href="/admin/finanzas" className="btn-ghost">{tr("Pagos", "Payments")}</Link>
            <Link href="/admin/reservas?attention=true" className="btn-primary">{pendientes ? `${pendientes} pendientes` : tr("Todo al día", "All caught up")}</Link>
          </>
        }
      >
        {tr("Así va TravelCol.online: ventas de experiencias y hospedaje, ingresos propios, suscripciones de negocios y lo que espera tu revisión.", "How TravelCol.online is doing: experience and lodging sales, own revenue, business subscriptions and what awaits your review.")}
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label={tr("Ingresos de TravelCol · 30 días", "TravelCol revenue · 30 days")}
            value={fullCOP(k.revenueCop30d)}
            delta={k.revenueDelta}
            hint={tr(`Comisiones ${compactCOP(k.commissionCop30d)} + cuotas de negocios ${compactCOP(k.subscriptionsCop30d)}`, `Commissions ${compactCOP(k.commissionCop30d)} + business invoices ${compactCOP(k.subscriptionsCop30d)}`)}
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Link href="/admin/negocios" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{tr("Recurrente mensual", "Monthly recurring")}</p>
                  <p className="text-lg font-bold">{compactCOP(k.mrrCop)}</p>
                  <p className="text-[11px] text-white/70">{k.activeBusinesses} {tr("negocios activos", "active businesses")}</p>
                </Link>
                <Link href="/admin/hospedaje" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">{tr("Por transferir a hoteles", "To transfer to hotels")}</p>
                  <p className="text-lg font-bold">{compactCOP(k.lodgingPayoutsDueCop)}</p>
                  <p className="text-[11px] text-white/70">{k.lodgingPayoutsDue} {tr("estadías terminadas", "completed stays")}</p>
                </Link>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric={['comision', 'cuotas']} color={BRAND.naranja400} tone="dark" height={90} />
            <p className="mt-1 text-[11px] text-white/60">{tr("Ingreso diario, últimos 30 días", "Daily revenue, last 30 days")}</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title={tr("Valor bruto vendido (GMV)", "Gross merchandise value (GMV)")}
            series={d.series}
            metrics={[{ key: 'experiencias', label: tr("Experiencias", "Experiences") }, { key: 'hospedaje', label: tr("Hospedaje", "Lodging") }]}
            subtitle={tr("Reservas pagadas y confirmadas, por fecha de confirmación", "Paid and confirmed bookings, by confirmation date")}
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tr("GMV 30 días", "GMV · 30 days")} value={compactCOP(k.gmvCop30d)} delta={k.gmvDelta} icon={TrendingUp} hint={tr("Experiencias y hospedaje", "Experiences and lodging")} />
        <Kpi label={tr("Reservas 30 días", "Bookings · 30 days")} value={thousands(k.bookings30d)} delta={k.bookingsDelta} icon={CalendarCheck} hint={tr(`${k.experienceBookings30d} experiencias · ${k.lodgingBookings30d} estadías (${k.nightsSold30d} noches)`, `${k.experienceBookings30d} experiences · ${k.lodgingBookings30d} stays (${k.nightsSold30d} nights)`)} href="/admin/reservas" />
        <Kpi label={tr("Usuarios nuevos", "New users")} value={thousands(k.newUsers30d)} delta={k.newUsersDelta} icon={UserPlus} hint={`${thousands(totalUsers)} cuentas en total`} href="/admin/usuarios" />
        <Kpi label={tr("Aprobación de pagos", "Payment approval rate")} value={k.paymentApprovalRate30d === null ? '—' : pct(k.paymentApprovalRate30d)} icon={CreditCard} hint={`${k.paymentAttempts30d} intentos en Wompi`} href="/admin/pagos" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Por atender", "To handle")} subtitle={tr("Colas de revisión y operación", "Review and operations queues")} className="lg:col-span-7" action={<span className="rounded-full bg-naranja-50 px-2.5 py-1 text-xs font-bold text-naranja-700">{pendientes} {tr("en total", "in total")}</span>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <QueueTile href="/admin/solicitudes" n={q.applications} label={tr("Solicitudes de proveedor", "Provider applications")} icon={ClipboardList} />
            <QueueTile href="/admin/servicios" n={q.servicesInReview} label={tr("Experiencias en revisión", "Experiences in review")} icon={BookOpen} />
            <QueueTile href="/admin/reservas?attention=true" n={q.bookingsAttention} label={tr("Reservas con alerta", "Bookings with alerts")} icon={CalendarCheck} />
            <QueueTile href="/admin/reembolsos" n={q.refunds + q.lodgingRefunds} label={tr("Reembolsos por ejecutar", "Refunds to execute")} icon={RotateCcw} />
            <QueueTile href="/admin/pqr" n={q.tickets} label={tr("PQR abiertas", "Open requests")} icon={MessageSquare} />
            <QueueTile href="/admin/negocios/verificacion" n={q.verificationDocs} label={tr("Documentos por verificar", "Documents to verify")} icon={BadgeCheck} />
            <QueueTile href="/admin/negocios/reportes" n={q.reports} label={tr("Reportes de negocios", "Business reports")} icon={Flag} />
            <QueueTile href="/admin/negocios" n={q.businessesInReview} label={tr("Negocios por aprobar", "Businesses to approve")} icon={ShoppingBag} />
          </div>
        </Panel>
        <Panel title={tr("De dónde vienen los ingresos", "Where revenue comes from")} subtitle={tr("Últimos 30 días", "Last 30 days")} className="lg:col-span-5">
          <SplitBar parts={[{ label: tr("Comisión de experiencias", "Experience commission"), value: k.commissionCop30d, color: SERIES_COLORS[0] }, { label: tr("Cuotas de negocios", "Business invoices"), value: k.subscriptionsCop30d, color: SERIES_COLORS[1] }]} />
          <h3 className="mt-6 mb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{tr("Suscripciones activas por plan", "Active subscriptions by plan")}</h3>
          <ul className="divide-y divide-selva-900/5 text-sm">
            {d.planMix.map((p) => (
              <li key={p.name} className="flex items-center justify-between py-2">
                <span className="font-medium text-selva-900">Plan {p.name} <span className="text-xs font-normal text-pizarra">· {p.count} {p.count === 1 ? tr('negocio', 'business') : tr('negocios', 'businesses')}</span></span>
                <span className="font-semibold tabular-nums">{compactCOP(p.mrr)}{tr('/mes', '/mo')}</span>
              </li>
            ))}
          </ul>
          {k.overdueInvoices > 0 && (
            <Link href="/admin/negocios" className="mt-3 flex items-center justify-between rounded-xl bg-coral-100 px-3 py-2 text-sm text-coral-600">
              <StatusDot status="OVERDUE" label={`${k.overdueInvoices} ${k.overdueInvoices === 1 ? 'cuota vencida' : 'cuotas vencidas'}`} />
              <span className="font-bold">{compactCOP(k.overdueInvoicesCop)}</span>
            </Link>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12" id="actividad">
        <div className="min-w-0 lg:col-span-8"><ActividadMunicipio vista="admin" base="/admin" modulo="/admin/finanzas" municipio={municipio} /></div>
        <div className="min-w-0 lg:col-span-4">
          <Asistente pendientes={[
            { n: q.businessesInReview, texto: tr('Aprobar negocios nuevos', 'Approve new businesses'), href: '/admin/negocios' },
            { n: q.verificationDocs, texto: tr('Verificar documentos', 'Verify documents'), href: '/admin/negocios/verificacion' },
            { n: q.refunds + q.lodgingRefunds, texto: tr('Ejecutar reembolsos', 'Process refunds'), href: '/admin/reembolsos' },
            { n: k.lodgingPayoutsDue, texto: tr('Transferir a hoteles', 'Pay out hotels'), href: '/admin/hospedaje' },
            { n: k.overdueInvoices, texto: tr('Cobrar cuotas vencidas', 'Collect overdue invoices'), href: '/admin/finanzas?tipo=CUOTA&estado=PENDIENTE' },
            { n: q.tickets, texto: tr('Responder PQR', 'Answer requests'), href: '/admin/pqr' },
            { n: q.reports, texto: tr('Revisar reportes de negocios', 'Review business reports'), href: '/admin/negocios/reportes' },
            { n: q.applications + q.servicesInReview, texto: tr('Revisar proveedores y experiencias', 'Review providers and experiences'), href: '/admin/solicitudes' },
          ]} alertas={[
            ...(k.overdueInvoices > 0 ? [{ texto: tr(`${k.overdueInvoices} ${k.overdueInvoices === 1 ? 'cuota vencida' : 'cuotas vencidas'}`, `${k.overdueInvoices} overdue ${k.overdueInvoices === 1 ? 'invoice' : 'invoices'}`), detalle: tr('Tras 5 días de gracia el negocio se suspende.', 'After 5 grace days the business is suspended.'), href: '/admin/finanzas?tipo=CUOTA&estado=PENDIENTE' }] : []),
            ...(q.tickets > 0 ? [{ texto: tr(`${q.tickets} PQR con plazo legal corriendo`, `${q.tickets} requests with a legal deadline running`), detalle: tr('15 días hábiles para responder.', '15 business days to reply.'), href: '/admin/pqr' }] : []),
            ...(k.lodgingPayoutsDue > 0 ? [{ texto: tr(`${k.lodgingPayoutsDue} transferencias a hoteles por hacer`, `${k.lodgingPayoutsDue} hotel payouts due`), href: '/admin/hospedaje' }] : []),
          ]} ideas={[
            { texto: tr('Compara ventas por municipio', 'Compare sales by town'), detalle: tr('Filtra Pagos y revisa cuál vende menos.', 'Filter Payments and see which town sells least.'), href: '/admin/finanzas' },
            { texto: tr('Invita negocios Gratis a pasar a Destacado', 'Invite Free businesses to upgrade to Featured'), detalle: tr('Con estadísticas ven cuántas visitas reciben.', 'With stats they see how many visits they get.'), href: '/admin/negocios' },
            { texto: tr('Publica los eventos de la temporada', 'Publish this season’s events'), href: '/admin/eventos' },
          ]} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Experiencias más vendidas", "Best-selling experiences")} subtitle={tr("Últimos 90 días", "Last 90 days")} className="lg:col-span-6" action={<PanelLink href="/admin/servicios">{tr("Catálogo", "Catalog")}</PanelLink>}>
          <RankList items={d.topServices.map((t) => ({ label: t.title, value: t.revenueCop, sub: tr(`${t.bookings} reservas · ${t.travelers} viajeros`, `${t.bookings} bookings · ${t.travelers} travelers`) }))} />
        </Panel>
        <Panel title={tr("Municipios que más venden", "Top-selling towns")} subtitle={tr("Últimos 90 días", "Last 90 days")} className="lg:col-span-6">
          <RankList items={d.topDestinations.map((t) => ({ label: t.name, value: t.totalCop, sub: tr(`Experiencias ${compactCOP(t.experiencesCop)} · Hospedaje ${compactCOP(t.lodgingCop)}`, `Experiences ${compactCOP(t.experiencesCop)} · Lodging ${compactCOP(t.lodgingCop)}`) }))} />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Comunidad", "Community")} subtitle={tr(`${thousands(newUsers)} registros en los últimos 12 meses`, `${thousands(newUsers)} sign-ups in the last 12 months`)} className="lg:col-span-7" action={<PanelLink href="/admin/usuarios">{tr("Usuarios", "Users")}</PanelLink>}>
          <AreaTrend points={d.series.monthly} metric="usuarios" format="int" color={SERIES_COLORS[2]} height={90} />
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {roles.map(([r, n]) => (
              <li key={r} className="rounded-xl bg-arena/60 px-3 py-2">
                <p className="text-[11px] text-pizarra">{LBL.role[r].replace(' (operativo)', '')}</p>
                <p className="font-bold text-selva-900 tabular-nums">{thousands(n)}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={tr("Directorio", "Directory")} subtitle={tr("Negocios por estado", "Businesses by status")} className="lg:col-span-5">
          <div className="flex justify-center"><Ring value={(() => { const total = Object.values(d.businessesByStatus).reduce((a, b) => a + b, 0); return total ? Math.round(((d.businessesByStatus.ACTIVE ?? 0) / total) * 1000) / 10 : null; })()} label={tr("publicados", "published")} /></div>
          <ul className="mt-4 space-y-1.5">
            {Object.entries(d.businessesByStatus).map(([s, n]) => (
              <li key={s} className="flex items-center justify-between text-sm"><StatusDot status={s} label={LBL.businessStatus[s as keyof typeof LBL.businessStatus] ?? s} /><span className="font-semibold">{n}</span></li>
            ))}
          </ul>
          <div className="mt-4 text-right"><PanelLink href="/admin/negocios">{tr("Ver negocios", "See businesses")}</PanelLink></div>
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-pizarra">
        <Receipt className="h-3.5 w-3.5" aria-hidden /> {tr("Cifras calculadas con los registros de la base de datos en hora de Colombia.", "Figures calculated from database records in Colombia time.")} <BedDouble className="h-3.5 w-3.5" aria-hidden /> {tr("Hospedaje: 0 % de comisión a hoteles con plan pago y 8 % al plan Gratis.", "Lodging: 0% commission for hotels on a paid plan and 8% on the Free plan.")}
      </p>
    </>
  );
}
