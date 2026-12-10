import Link from 'next/link';
import { AlertTriangle, BadgeCheck, BookOpen, CalendarCheck, ClipboardList, Clock, Flag, MessageSquare, ShoppingBag, Star, Timer } from 'lucide-react';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { labelsFor, REPORT_REASON_LABELS, type PqrType } from '@travelcol/contracts';
import type { SupportDashboard as Data } from '@/lib/dashboard-types';
import { formatDate, formatShort } from '@/lib/format';
import { AreaTrend, TrendBars } from './charts';
import { BRAND, SERIES_COLORS, hoursText, thousands } from './format';
import { Avatar, DashHeader, HeroCard, Kpi, Panel, PanelLink, QueueTile, SplitBar, StatusDot } from './ui';

const TYPE_COLORS = [SERIES_COLORS[0], SERIES_COLORS[1], SERIES_COLORS[2], BRAND.tierra600, BRAND.anil700];

export async function SupportDashboard({ d, name }: { d: Data; name: string }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const DOC: Record<string, string> = { RUT: 'RUT', CAMARA_COMERCIO: tr("Cámara de Comercio", "Chamber of Commerce"), RNT: 'RNT' };
  const k = d.kpis;
  const q = d.queues;
  const abiertas = k.open + k.inProgress;
  const moderacion = q.servicesInReview + q.verificationDocs + q.reports + q.businessesInReview + q.applications;
  return (
    <>
      <DashHeader
        name={name}
        role={tr('Soporte', 'Support')}
        figures={[{ label: tr('PQR abiertas', 'Open requests'), value: String(k.open + k.inProgress) }, { label: tr('Por moderar', 'To moderate'), value: String(moderacion) }]}
        actions={<Link href="/admin/pqr" className="btn-primary">{tr("Atender PQR", "Handle requests")}</Link>}
      >
        {tr("Tu turno de hoy: PQR de viajeros, contenido por moderar, reportes de negocios y reservas con alerta.", "Today’s shift: traveler requests, content to moderate, business reports and bookings with alerts.")}
      </DashHeader>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <HeroCard
            label={tr("PQR por responder", "Requests to answer")}
            value={thousands(abiertas)}
            hint={k.oldestOpenHours === null ? 'No hay PQR pendientes' : `La más antigua lleva ${hoursText(k.oldestOpenHours)} esperando`}
            footer={
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-white/10 p-3"><p className="text-[11px] text-white/70">{tr("Nuevas", "New")}</p><p className="text-lg font-bold">{k.open}</p></div>
                <div className="rounded-xl bg-white/10 p-3"><p className="text-[11px] text-white/70">{tr("En gestión", "In progress")}</p><p className="text-lg font-bold">{k.inProgress}</p></div>
              </div>
            }
          >
            <AreaTrend points={d.series.daily} metric="recibidas" format="int" color={BRAND.naranja400} tone="dark" height={80} />
            <p className="mt-1 text-[11px] text-white/60">{tr("PQR recibidas por día, últimos 30 días", "Requests received per day, last 30 days")}</p>
          </HeroCard>
        </div>
        <Panel className="lg:col-span-8">
          <TrendBars
            title={tr("PQR recibidas y cerradas", "Requests received and closed")}
            headline="recibidas"
            mode="group"
            format="int"
            series={d.series}
            metrics={[{ key: 'recibidas', label: tr("Recibidas", "Received") }, { key: 'cerradas', label: tr("Cerradas", "Closed") }]}
            subtitle={tr("Si las cerradas siguen a las recibidas, la bandeja está bajo control", "If closed requests keep pace with received ones, the inbox is under control")}
          />
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tr("Tiempo de respuesta (mediana)", "Response time (median)")} value={hoursText(k.medianResolutionHours)} icon={Timer} hint={`${k.closed90d} PQR cerradas en 90 días`} />
        <Kpi label={tr("Pendientes de moderación", "Pending moderation")} value={moderacion} icon={ClipboardList} hint={tr("Experiencias, negocios, documentos y reportes", "Experiences, businesses, documents and reports")} />
        <Kpi label={tr("Reservas con alerta", "Bookings with alerts")} value={q.bookingsAttention} icon={AlertTriangle} hint={tr("Pagos tardíos o datos por revisar", "Late payments or details to review")} href="/admin/reservas?attention=true" />
        <Kpi label={tr("Reseñas nuevas (7 días)", "New reviews (7 days)")} value={k.reviews7d} icon={Star} hint={tr("Experiencias y negocios", "Experiences and businesses")} href="/admin/resenas" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Panel title={tr("Bandeja de PQR", "Requests inbox")} subtitle={tr("Primero las más antiguas sin cerrar", "Oldest unclosed first")} className="lg:col-span-8" action={<PanelLink href="/admin/pqr">{tr("Ir a PQR", "Go to requests")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.tickets.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={t.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{t.subject}</p>
                  <p className="truncate text-xs text-pizarra">{t.radicado} · {t.fullName} · {LBL.pqrType[t.type as PqrType]?.split(' (')[0] ?? t.type}</p>
                </div>
                <div className="hidden text-right text-xs text-pizarra sm:block">{formatDate(t.createdAt, tr.idioma)}</div>
                <StatusDot status={t.status} />
              </li>
            ))}
            {!d.tickets.length && <li className="py-6 text-center text-sm text-pizarra">{tr("No hay PQR registradas.", "No requests recorded.")}</li>}
          </ul>
        </Panel>
        <Panel title={tr("PQR abiertas por tipo", "Open requests by type")} className="lg:col-span-4">
          {Object.keys(d.openByType).length ? (
            <SplitBar format="int" parts={Object.entries(d.openByType).map(([t, n], i) => ({ label: LBL.pqrType[t as PqrType]?.split(' (')[0] ?? t, value: n, color: TYPE_COLORS[i % TYPE_COLORS.length]! }))} />
          ) : (
            <p className="text-sm text-pizarra">{tr("Sin PQR abiertas. ¡Buen trabajo!", "No open requests. Good job!")}</p>
          )}
          <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide text-pizarra uppercase">{tr("Colas de moderación", "Moderation queues")}</h3>
          <div className="grid gap-2.5">
            <QueueTile href="/admin/servicios" n={q.servicesInReview} label={tr("Experiencias en revisión", "Experiences in review")} icon={BookOpen} />
            <QueueTile href="/admin/negocios" n={q.businessesInReview} label={tr("Negocios por aprobar", "Businesses to approve")} icon={ShoppingBag} />
            <QueueTile href="/admin/solicitudes" n={q.applications} label={tr("Solicitudes de proveedor", "Provider applications")} icon={ClipboardList} />
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel title={tr("Reportes de negocios", "Business reports")} subtitle={tr("Abiertos", "Open")} action={<PanelLink href="/admin/negocios/reportes">{tr("Revisar", "Review")}</PanelLink>}>
          <ul className="space-y-3">
            {d.reports.map((r) => (
              <li key={r.id} className="rounded-xl border border-selva-900/8 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-selva-900"><Flag className="h-4 w-4 text-coral-500" aria-hidden />{r.business.name}</p>
                <p className="mt-0.5 text-xs font-medium text-naranja-700">{REPORT_REASON_LABELS[r.reason as keyof typeof REPORT_REASON_LABELS] ?? r.reason}</p>
                <p className="mt-1 line-clamp-2 text-xs text-pizarra">{r.details}</p>
              </li>
            ))}
            {!d.reports.length && <li className="text-sm text-pizarra">{tr("Sin reportes abiertos.", "No open reports.")}</li>}
          </ul>
        </Panel>
        <Panel title={tr("Documentos por verificar", "Documents to verify")} subtitle={tr("RUT, Cámara de Comercio y RNT", "RUT, Chamber of Commerce and RNT")} action={<PanelLink href="/admin/negocios/verificacion">{tr("Verificar", "Verify")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.verificationDocs.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-selva-100 text-selva-800"><BadgeCheck className="h-4 w-4" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-selva-900">{v.business.name}</p>
                  <p className="text-xs text-pizarra">{DOC[v.type] ?? v.type} · {formatDate(v.createdAt, tr.idioma)}</p>
                </div>
              </li>
            ))}
            {!d.verificationDocs.length && <li className="py-2 text-sm text-pizarra">{tr("No hay documentos pendientes.", "No pending documents.")}</li>}
          </ul>
        </Panel>
        <Panel title={tr("Reservas con alerta", "Bookings with alerts")} action={<PanelLink href="/admin/reservas?attention=true">{tr("Revisar", "Review")}</PanelLink>}>
          <ul className="divide-y divide-selva-900/5">
            {d.attention.map((b) => (
              <li key={b.id} className="py-2.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-selva-900"><CalendarCheck className="h-4 w-4 text-naranja-600" aria-hidden /><span className="truncate">{b.serviceTitle}</span></p>
                <p className="text-xs text-pizarra">{b.code} · {b.traveler}</p>
                <p className="flex items-center gap-1 text-xs text-pizarra"><Clock className="h-3 w-3" aria-hidden />{formatShort(b.startsAt, tr.idioma)}</p>
              </li>
            ))}
            {!d.attention.length && <li className="py-2 text-sm text-pizarra">{tr("Ninguna reserva requiere atención.", "No booking needs attention.")}</li>}
          </ul>
        </Panel>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-pizarra"><MessageSquare className="h-3.5 w-3.5" aria-hidden /> {tr("Las PQR deben responderse dentro de 15 días hábiles (Ley 1755 de 2015).", "Requests must be answered within 15 business days (Law 1755 of 2015).")}</p>
    </>
  );
}
