import type { AdminDashboard, BusinessDashboard, ProviderDashboard, Queues, SupportDashboard, TravelerDashboard } from '@/lib/dashboard-types';
import type { AvisoItem } from './Asistente';
import { fullCOP } from './format';

interface Avisos { ideas: AvisoItem[]; tareas: AvisoItem[]; alertas: AvisoItem[] }

const si = (cond: unknown, item: AvisoItem): AvisoItem[] => (cond ? [item] : []);

function colas(q: Queues, admin: boolean): AvisoItem[] {
  return [
    ...si(q.applications, { n: q.applications, texto: 'Solicitudes de proveedor por revisar', href: '/admin/solicitudes', tono: 'aviso' }),
    ...si(q.businessesInReview, { n: q.businessesInReview, texto: 'Negocios esperando aprobación', href: '/admin/negocios?status=PENDING_REVIEW', tono: 'aviso' }),
    ...si(q.servicesInReview, { n: q.servicesInReview, texto: 'Experiencias en revisión', href: '/admin/servicios', tono: 'aviso' }),
    ...si(q.verificationDocs, { n: q.verificationDocs, texto: 'Documentos de verificación pendientes', href: '/admin/negocios/verificacion', tono: 'aviso' }),
    ...si(q.tickets, { n: q.tickets, texto: 'PQR abiertas', href: '/admin/pqr', tono: 'aviso' }),
    ...si(admin && q.refunds, { n: q.refunds, texto: 'Reembolsos solicitados', href: '/admin/reembolsos', tono: 'aviso' }),
    ...si(q.lodgingRefunds, { n: q.lodgingRefunds, texto: 'Reembolsos de hospedaje solicitados', href: '/admin/hospedaje', tono: 'aviso' }),
  ];
}

export function avisosAdmin(d: AdminDashboard): Avisos {
  const k = d.kpis;
  const top = d.topDestinations[0];
  return {
    alertas: [
      ...si(d.queues.bookingsAttention, { n: d.queues.bookingsAttention, texto: 'Reservas que necesitan atención', href: '/admin/reservas', tono: 'alerta' }),
      ...si(k.overdueInvoices, { n: k.overdueInvoices, texto: 'Cuotas vencidas por {v}', vars: { v: fullCOP(k.overdueInvoicesCop) }, href: '/admin/movimientos?tipo=CUOTA&estado=PENDIENTE', tono: 'alerta' }),
      ...si(d.queues.reports, { n: d.queues.reports, texto: 'Reportes de negocios abiertos', href: '/admin/negocios/reportes', tono: 'alerta' }),
      ...si(k.paymentApprovalRate30d !== null && k.paymentApprovalRate30d < 0.7, { texto: 'La aprobación de pagos está baja: revisa los rechazos en Pagos.', href: '/admin/movimientos?estado=RECHAZADO', tono: 'alerta' }),
    ],
    tareas: [
      ...colas(d.queues, true),
      ...si(k.lodgingPayoutsDue, { n: k.lodgingPayoutsDue, texto: 'Pagos a hoteles por transferir ({v})', vars: { v: fullCOP(k.lodgingPayoutsDueCop) }, href: '/admin/hospedaje', tono: 'aviso' }),
    ],
    ideas: [
      ...si(top, { texto: '{m} es el municipio que más vende: mira sus pagos.', vars: { m: top?.name ?? '' }, href: `/admin/movimientos?municipio=${encodeURIComponent((top?.name ?? '').toLowerCase().replace(/\s+/g, '-'))}`, tono: 'bien' }),
      { texto: 'Revisa todos los pagos por municipio en un solo lugar.', href: '/admin/movimientos', tono: 'bien' },
      ...si(d.planMix.length, { texto: 'Los planes Destacado y Premium sostienen los ingresos fijos: revisa los negocios en plan Gratis para invitarlos a mejorar.', href: '/admin/negocios', tono: 'bien' }),
    ],
  };
}

export function avisosSoporte(d: SupportDashboard): Avisos {
  const k = d.kpis;
  return {
    alertas: [
      ...si(k.oldestOpenHours !== null && k.oldestOpenHours > 72, { n: k.oldestOpenHours ?? 0, texto: 'Horas lleva abierta la PQR más antigua', href: '/admin/pqr', tono: 'alerta' }),
      ...si(d.queues.bookingsAttention, { n: d.queues.bookingsAttention, texto: 'Reservas que necesitan atención', href: '/admin/reservas', tono: 'alerta' }),
      ...si(d.queues.reports, { n: d.queues.reports, texto: 'Reportes de negocios abiertos', href: '/admin/negocios/reportes', tono: 'alerta' }),
    ],
    tareas: colas(d.queues, false),
    ideas: [
      { texto: 'Responde primero las PQR más antiguas: el plazo legal es de 15 días hábiles.', href: '/admin/pqr', tono: 'bien' },
      { texto: 'Consulta cualquier pago por municipio o código en el módulo Pagos.', href: '/admin/movimientos', tono: 'bien' },
    ],
  };
}

export function avisosProveedor(d: ProviderDashboard): Avisos {
  const k = d.kpis;
  return {
    alertas: [
      ...si(!d.provider.rntVerified, { texto: 'Tu RNT aún no está verificado: súbelo en Documentos.', href: '/proveedor/documentos', tono: 'alerta' }),
      ...si(d.provider.status !== 'APPROVED', { texto: 'Tu perfil de proveedor no está activo.', href: '/proveedor/perfil', tono: 'alerta' }),
    ],
    tareas: [
      ...si(k.upcomingBookings, { n: k.upcomingBookings, texto: 'Reservas próximas ({v} viajeros)', vars: { v: k.upcomingTravelers }, href: '/proveedor/reservas', tono: 'aviso' }),
      ...si(d.servicesByStatus.DRAFT, { n: d.servicesByStatus.DRAFT ?? 0, texto: 'Experiencias en borrador por enviar a revisión', href: '/proveedor/servicios', tono: 'aviso' }),
      ...si(d.servicesByStatus.REJECTED, { n: d.servicesByStatus.REJECTED ?? 0, texto: 'Experiencias con cambios solicitados', href: '/proveedor/servicios', tono: 'aviso' }),
      ...si(k.pendingSettlementCop, { texto: 'Liquidación pendiente por {v}', vars: { v: fullCOP(k.pendingSettlementCop) }, href: '/proveedor/finanzas', tono: 'aviso' }),
    ],
    ideas: [
      ...si(k.occupancy30d !== null && k.occupancy30d < 0.4, { texto: 'Tu ocupación está baja: abre fechas de fin de semana o ajusta el precio.', href: '/proveedor/servicios', tono: 'bien' }),
      ...si(k.ratingCount < 5, { texto: 'Pide a tus viajeros que dejen reseña: las experiencias con reseñas venden más.', tono: 'bien' }),
      { texto: 'Mira tus ventas por municipio en Pagos.', href: '/proveedor/pagos', tono: 'bien' },
    ],
  };
}

export function avisosNegocio(d: BusinessDashboard): Avisos {
  const k = d.kpis;
  const gratis = d.businesses.filter((b) => b.plan.priceCop === 0).length;
  const vence = d.nextInvoice ? Math.ceil((new Date(d.nextInvoice.dueAt).getTime() - Date.now()) / 86_400_000) : null;
  return {
    alertas: [
      ...si(d.nextInvoice && vence !== null && vence <= 7, { n: Math.max(0, vence ?? 0), texto: 'Días para pagar la cuota {c} ({v})', vars: { c: d.nextInvoice?.code ?? '', v: fullCOP(d.nextInvoice?.amountCop ?? 0) }, href: '/cuenta/negocios', tono: 'alerta' }),
      ...si(d.businesses.some((b) => b.status === 'SUSPENDED'), { texto: 'Tienes un negocio suspendido.', href: '/cuenta/negocios', tono: 'alerta' }),
    ],
    tareas: [
      ...si(k.unreadConversations, { n: k.unreadConversations, texto: 'Conversaciones sin leer', href: '/cuenta/mensajes', tono: 'aviso' }),
      ...si(k.upcomingStays, { n: k.upcomingStays, texto: 'Estadías próximas en tus hospedajes', href: '/cuenta/negocios', tono: 'aviso' }),
      ...si(d.businesses.some((b) => !b.verified), { texto: 'Verifica tu negocio gratis con RUT, Cámara de Comercio o RNT.', href: '/cuenta/negocios', tono: 'aviso' }),
    ],
    ideas: [
      ...si(gratis, { n: gratis, texto: 'Negocios en plan Gratis: con Destacado apareces antes en tu categoría y en el mapa.', href: '/para-negocios#planes', tono: 'bien' }),
      ...si(k.hasLodging, { texto: 'Mira las ventas de tus hospedajes por municipio en Pagos.', href: '/cuenta/pagos?vista=ventas', tono: 'bien' }),
      ...si(k.ratingCount < 5, { texto: 'Responde las reseñas: los viajeros confían más en negocios que contestan.', tono: 'bien' }),
    ],
  };
}

export function avisosViajero(d: TravelerDashboard): Avisos {
  const k = d.kpis;
  return {
    alertas: [
      ...si(k.pendingPayments, { n: k.pendingPayments, texto: 'Reservas esperando tu pago', href: '/cuenta/reservas', tono: 'alerta' }),
    ],
    tareas: [
      ...si(k.unreadMessages, { n: k.unreadMessages, texto: 'Mensajes sin leer', href: '/cuenta/mensajes', tono: 'aviso' }),
      ...si(d.toReview.length, { n: d.toReview.length, texto: 'Experiencias por calificar', href: '/cuenta/reservas', tono: 'aviso' }),
      ...si(k.upcoming, { n: k.upcoming, texto: 'Planes próximos', href: '/cuenta/reservas', tono: 'aviso' }),
    ],
    ideas: [
      ...si(k.placesVisited < 3, { texto: 'Aún te faltan municipios por conocer: mira sus mapas con bancos, hospitales y servicios.', href: '/destinos', tono: 'bien' }),
      { texto: 'Todos tus pagos, por municipio, están en el módulo Pagos.', href: '/cuenta/pagos', tono: 'bien' },
    ],
  };
}
