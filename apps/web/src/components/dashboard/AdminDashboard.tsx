import Link from 'next/link';
import {
  BadgeCheck, BedDouble, BookOpen, CalendarCheck, ClipboardList, CreditCard, Flag, MessageSquare, Receipt, RotateCcw, ShoppingBag, TrendingUp, UserPlus,
} from 'lucide-react';
import { LABELS, type UserRole } from '@travelcol/contracts';
import type { AdminDashboard as Data } from '@/lib/dashboard-types';
import { AreaTrend, Ring, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, compactCOP, fullCOP, pct, thousands } from './format';
import { DashHeader, HeroCard, Kpi, MoneyTable, Panel, PanelLink, QueueTile, RankList, SplitBar, StatusDot } from './ui';

import { getT } from '@/lib/i18n/server';
export async function AdminDashboard({ d, name }: { d: Data; name: string }) {
  const t = await getT();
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
        role="Administración"
        actions={
          <>
            <Link href="/admin/reportes" className="btn-ghost">Reportes</Link>
            <Link href="/admin/reservas?attention=true" className="btn-primary">{pendientes ? `${pendientes} pendientes` : 'Todo al día'}</Link>
          </>
        }
      >
        {t('Así va TravelCol.online: ventas de experiencias y hospedaje, ingresos propios, suscripciones de negocios y lo que espera tu revisión.')}
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label={t('Ingresos de TravelCol · 30 días')}
            value={fullCOP(k.revenueCop30d)}
            delta={k.revenueDelta}
            hint={t('Comisiones {p0} + cuotas de negocios {p1}', { p0: compactCOP(k.commissionCop30d), p1: compactCOP(k.subscriptionsCop30d) })}
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Link href="/admin/negocios" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">Recurrente mensual</p>
                  <p className="text-lg font-bold">{compactCOP(k.mrrCop)}</p>
                  <p className="text-[11px] text-white/70">{k.activeBusinesses} negocios activos</p>
                </Link>
                <Link href="/admin/hospedaje" className="rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15">
                  <p className="text-[11px] text-white/70">Por transferir a hoteles</p>
                  <p className="text-lg font-bold">{compactCOP(k.lodgingPayoutsDueCop)}</p>
                  <p className="text-[11px] text-white/70">{k.lodgingPayoutsDue} {t('estadías terminadas')}</p>
                </Link>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric={['comision', 'cuotas']} color={BRAND.naranja400} tone="dark" height={90} />
            <p className="mt-1 text-[11px] text-white/60">{t('Ingreso diario, últimos 30 días')}</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title={t('Valor bruto vendido (GMV)')}
            series={d.series}
            metrics={[{ key: 'experiencias', label: 'Experiencias' }, { key: 'hospedaje', label: 'Hospedaje' }]}
            subtitle={t('Reservas pagadas y confirmadas, por fecha de confirmación')}
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t('GMV 30 días')} value={compactCOP(k.gmvCop30d)} delta={k.gmvDelta} icon={TrendingUp} hint={t('Experiencias y hospedaje')} />
        <Kpi label={t('Reservas 30 días')} value={thousands(k.bookings30d)} delta={k.bookingsDelta} icon={CalendarCheck} hint={t('{p0} experiencias · {p1} estadías ({p2} noches)', { p0: k.experienceBookings30d, p1: k.lodgingBookings30d, p2: k.nightsSold30d })} href="/admin/reservas" />
        <Kpi label={t('Usuarios nuevos')} value={thousands(k.newUsers30d)} delta={k.newUsersDelta} icon={UserPlus} hint={t('{p0} cuentas en total', { p0: thousands(totalUsers) })} href="/admin/usuarios" />
        <Kpi label={t('Aprobación de pagos')} value={k.paymentApprovalRate30d === null ? '—' : pct(k.paymentApprovalRate30d)} icon={CreditCard} hint={t('{p0} intentos en Wompi', { p0: k.paymentAttempts30d })} href="/admin/pagos" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Por atender')} subtitle={t('Colas de revisión y operación')} className="lg:col-span-7" action={<span className="rounded-full bg-naranja-50 px-2.5 py-1 text-xs font-bold text-naranja-700">{pendientes} {t('en total')}</span>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <QueueTile href="/admin/solicitudes" n={q.applications} label={t('Solicitudes de proveedor')} icon={ClipboardList} />
            <QueueTile href="/admin/servicios" n={q.servicesInReview} label={t('Experiencias en revisión')} icon={BookOpen} />
            <QueueTile href="/admin/reservas?attention=true" n={q.bookingsAttention} label={t('Reservas con alerta')} icon={CalendarCheck} />
            <QueueTile href="/admin/reembolsos" n={q.refunds + q.lodgingRefunds} label={t('Reembolsos por ejecutar')} icon={RotateCcw} />
            <QueueTile href="/admin/pqr" n={q.tickets} label={t('PQR abiertas')} icon={MessageSquare} />
            <QueueTile href="/admin/negocios/verificacion" n={q.verificationDocs} label={t('Documentos por verificar')} icon={BadgeCheck} />
            <QueueTile href="/admin/negocios/reportes" n={q.reports} label={t('Reportes de negocios')} icon={Flag} />
            <QueueTile href="/admin/negocios" n={q.businessesInReview} label={t('Negocios por aprobar')} icon={ShoppingBag} />
          </div>
        </Panel>
        <Panel title={t('De dónde vienen los ingresos')} subtitle={t('Últimos 30 días')} className="lg:col-span-5">
          <SplitBar parts={[{ label: 'Comisión de experiencias', value: k.commissionCop30d, color: SERIES_COLORS[0] }, { label: 'Cuotas de negocios', value: k.subscriptionsCop30d, color: SERIES_COLORS[1] }]} />
          <h3 className="mt-6 mb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{t('Suscripciones activas por plan')}</h3>
          <ul className="divide-y divide-selva-900/5 text-sm">
            {d.planMix.map((p) => (
              <li key={p.name} className="flex items-center justify-between py-2">
                <span className="font-medium text-selva-900">Plan {p.name} <span className="text-xs font-normal text-pizarra">· {p.count} {p.count === 1 ? 'negocio' : 'negocios'}</span></span>
                <span className="font-semibold tabular-nums">{compactCOP(p.mrr)}{t('/mes')}</span>
              </li>
            ))}
          </ul>
          {k.overdueInvoices > 0 && (
            <Link href="/admin/negocios" className="mt-3 flex items-center justify-between rounded-xl bg-coral-100 px-3 py-2 text-sm text-coral-600">
              <StatusDot status="OVERDUE" label={`${k.overdueInvoices} ${k.overdueInvoices === 1 ? t('cuota vencida') : t('cuotas vencidas')}`} />
              <span className="font-bold">{compactCOP(k.overdueInvoicesCop)}</span>
            </Link>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Historial de pagos')} subtitle={t('Últimos cobros aprobados en la plataforma')} className="lg:col-span-12" action={<PanelLink href="/admin/pagos">{t('Ver todos')}</PanelLink>}>
          <MoneyTable rows={d.recentPayments} />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Experiencias más vendidas')} subtitle={t('Últimos 90 días')} className="lg:col-span-6" action={<PanelLink href="/admin/servicios">{t('Catálogo')}</PanelLink>}>
          <RankList items={d.topServices.map((ev) => ({ label: t(ev.title), value: ev.revenueCop, sub: `${ev.bookings} reservas · ${ev.travelers} viajeros` }))} />
        </Panel>
        <Panel title={t('Municipios que más venden')} subtitle={t('Últimos 90 días')} className="lg:col-span-6">
          <RankList items={d.topDestinations.map((ev) => ({ label: ev.name, value: ev.totalCop, sub: `Experiencias ${compactCOP(ev.experiencesCop)} · Hospedaje ${compactCOP(ev.lodgingCop)}` }))} />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={t('Comunidad')} subtitle={t('{p0} registros en los últimos 12 meses', { p0: thousands(newUsers) })} className="lg:col-span-7" action={<PanelLink href="/admin/usuarios">{t('Usuarios')}</PanelLink>}>
          <AreaTrend points={d.series.monthly} metric="usuarios" format="int" color={SERIES_COLORS[2]} height={90} />
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {roles.map(([r, n]) => (
              <li key={r} className="rounded-xl bg-arena/60 px-3 py-2">
                <p className="text-[11px] text-pizarra">{LABELS.role[r].replace(' (operativo)', '')}</p>
                <p className="font-bold text-selva-900 tabular-nums">{thousands(n)}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t('Directorio')} subtitle={t('Negocios por estado')} className="lg:col-span-5">
          <div className="flex justify-center"><Ring value={(() => { const total = Object.values(d.businessesByStatus).reduce((a, b) => a + b, 0); return total ? Math.round(((d.businessesByStatus.ACTIVE ?? 0) / total) * 1000) / 10 : null; })()} label="publicados" /></div>
          <ul className="mt-4 space-y-1.5">
            {Object.entries(d.businessesByStatus).map(([s, n]) => (
              <li key={s} className="flex items-center justify-between text-sm"><StatusDot status={s} label={LABELS.businessStatus[s as keyof typeof LABELS.businessStatus] ?? s} /><span className="font-semibold">{n}</span></li>
            ))}
          </ul>
          <div className="mt-4 text-right"><PanelLink href="/admin/negocios">{t('Ver negocios')}</PanelLink></div>
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-pizarra">
        <Receipt className="h-3.5 w-3.5" aria-hidden /> {t('Cifras calculadas con los registros de la base de datos en hora de Colombia.')} <BedDouble className="h-3.5 w-3.5" aria-hidden /> El hospedaje se transfiere al hotel sin comisión.
      </p>
    </>
  );
}
