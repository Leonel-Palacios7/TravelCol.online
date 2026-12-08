import Link from 'next/link';
import { AlertTriangle, BadgeCheck, BookOpen, CalendarCheck, ClipboardList, Clock, Flag, MessageSquare, ShoppingBag, Star, Timer } from 'lucide-react';
import { LABELS, REPORT_REASON_LABELS, type PqrType } from '@travelcol/contracts';
import type { SupportDashboard as Data } from '@/lib/dashboard-types';
import { formatDate, formatShort } from '@/lib/format';
import { AreaTrend, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, hoursText, thousands } from './format';
import { Avatar, DashHeader, HeroCard, Kpi, Panel, PanelLink, QueueTile, SplitBar, StatusDot } from './ui';

const DOC: Record<string, string> = { RUT: 'RUT', CAMARA_COMERCIO: 'Cámara de Comercio', RNT: 'RNT' };
const TYPE_COLORS = [SERIES_COLORS[0], SERIES_COLORS[1], SERIES_COLORS[2], BRAND.tierra600, BRAND.anil700];

export function SupportDashboard({ d, name }: { d: Data; name: string }) {
  const k = d.kpis;
  const q = d.queues;
  const abiertas = k.open + k.inProgress;
  const moderacion = q.servicesInReview + q.verificationDocs + q.reports + q.businessesInReview + q.applications;
  return (
    <>
      <DashHeader
        name={name}
        role="Soporte"
        actions={<Link href="/admin/pqr" className="btn-primary">Atender PQR</Link>}
      >
        Tu turno de hoy: PQR de viajeros, contenido por moderar, reportes de negocios y reservas con alerta.
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label="PQR por responder"
            value={thousands(abiertas)}
            hint={k.oldestOpenHours === null ? 'No hay PQR pendientes' : `La más antigua lleva ${hoursText(k.oldestOpenHours)} esperando`}
            footer={
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-white/10 p-3"><p className="text-[11px] text-white/70">Nuevas</p><p className="text-lg font-bold">{k.open}</p></div>
                <div className="rounded-xl bg-white/10 p-3"><p className="text-[11px] text-white/70">En gestión</p><p className="text-lg font-bold">{k.inProgress}</p></div>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric="recibidas" format="int" color={BRAND.naranja400} tone="dark" height={80} />
            <p className="mt-1 text-[11px] text-white/60">PQR recibidas por día, últimos 30 días</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title="PQR recibidas y cerradas"
            headline="recibidas"
            mode="group"
            format="int"
            series={d.series}
            metrics={[{ key: 'recibidas', label: 'Recibidas' }, { key: 'cerradas', label: 'Cerradas' }]}
            subtitle="Si las cerradas siguen a las recibidas, la bandeja está bajo control"
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Tiempo de respuesta (mediana)" value={hoursText(k.medianResolutionHours)} icon={Timer} hint={`${k.closed90d} PQR cerradas en 90 días`} />
        <Kpi label="Pendientes de moderación" value={moderacion} icon={ClipboardList} hint="Experiencias, negocios, documentos y reportes" />
        <Kpi label="Reservas con alerta" value={q.bookingsAttention} icon={AlertTriangle} hint="Pagos tardíos o datos por revisar" href="/admin/reservas?attention=true" />
        <Kpi label="Reseñas nuevas (7 días)" value={k.reviews7d} icon={Star} hint="Experiencias y negocios" href="/admin/resenas" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title="Bandeja de PQR" subtitle="Primero las más antiguas sin cerrar" className="lg:col-span-8" action={<PanelLink href="/admin/pqr">Ir a PQR</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.tickets.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={t.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{t.subject}</p>
                  <p className="truncate text-xs text-pizarra">{t.radicado} · {t.fullName} · {LABELS.pqrType[t.type as PqrType]?.split(' (')[0] ?? t.type}</p>
                </div>
                <div className="hidden text-right text-xs text-pizarra sm:block">{formatDate(t.createdAt)}</div>
                <StatusDot status={t.status} />
              </li>
            ))}
            {!d.tickets.length && <li className="py-6 text-center text-sm text-pizarra">No hay PQR registradas.</li>}
          </ul>
        </Panel>
        <Panel title="PQR abiertas por tipo" className="lg:col-span-4">
          {Object.keys(d.openByType).length ? (
            <SplitBar format="int" parts={Object.entries(d.openByType).map(([t, n], i) => ({ label: LABELS.pqrType[t as PqrType]?.split(' (')[0] ?? t, value: n, color: TYPE_COLORS[i % TYPE_COLORS.length]! }))} />
          ) : (
            <p className="text-sm text-pizarra">Sin PQR abiertas. ¡Buen trabajo!</p>
          )}
          <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide text-pizarra uppercase">Colas de moderación</h3>
          <div className="grid gap-2.5">
            <QueueTile href="/admin/servicios" n={q.servicesInReview} label="Experiencias en revisión" icon={BookOpen} />
            <QueueTile href="/admin/negocios" n={q.businessesInReview} label="Negocios por aprobar" icon={ShoppingBag} />
            <QueueTile href="/admin/solicitudes" n={q.applications} label="Solicitudes de proveedor" icon={ClipboardList} />
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel title="Reportes de negocios" subtitle="Abiertos" action={<PanelLink href="/admin/negocios/reportes">Revisar</PanelLink>}>
          <ul className="space-y-3">
            {d.reports.map((r) => (
              <li key={r.id} className="rounded-xl border border-selva-900/8 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-selva-900"><Flag className="h-4 w-4 text-coral-500" aria-hidden />{r.business.name}</p>
                <p className="mt-0.5 text-xs font-medium text-naranja-700">{REPORT_REASON_LABELS[r.reason as keyof typeof REPORT_REASON_LABELS] ?? r.reason}</p>
                <p className="mt-1 line-clamp-2 text-xs text-pizarra">{r.details}</p>
              </li>
            ))}
            {!d.reports.length && <li className="text-sm text-pizarra">Sin reportes abiertos.</li>}
          </ul>
        </Panel>
        <Panel title="Documentos por verificar" subtitle="RUT, Cámara de Comercio y RNT" action={<PanelLink href="/admin/negocios/verificacion">Verificar</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.verificationDocs.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-selva-100 text-selva-800"><BadgeCheck className="h-4 w-4" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{v.business.name}</p>
                  <p className="text-xs text-pizarra">{DOC[v.type] ?? v.type} · {formatDate(v.createdAt)}</p>
                </div>
              </li>
            ))}
            {!d.verificationDocs.length && <li className="py-2 text-sm text-pizarra">No hay documentos pendientes.</li>}
          </ul>
        </Panel>
        <Panel title="Reservas con alerta" action={<PanelLink href="/admin/reservas?attention=true">Revisar</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.attention.map((b) => (
              <li key={b.id} className="py-2.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-selva-900"><CalendarCheck className="h-4 w-4 text-naranja-600" aria-hidden /><span className="truncate">{b.serviceTitle}</span></p>
                <p className="text-xs text-pizarra">{b.code} · {b.traveler}</p>
                <p className="flex items-center gap-1 text-xs text-pizarra"><Clock className="h-3 w-3" aria-hidden />{formatShort(b.startsAt)}</p>
              </li>
            ))}
            {!d.attention.length && <li className="py-2 text-sm text-pizarra">Ninguna reserva requiere atención.</li>}
          </ul>
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-pizarra"><MessageSquare className="h-3.5 w-3.5" aria-hidden /> Las PQR deben responderse dentro de 15 días hábiles (Ley 1755 de 2015).</p>
    </>
  );
}
