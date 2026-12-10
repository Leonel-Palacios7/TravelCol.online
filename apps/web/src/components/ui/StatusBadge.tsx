import { LABELS } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

const TONES: Record<string, string> = {
  CONFIRMED: 'bg-selva-100 text-selva-800',
  APPROVED: 'bg-selva-100 text-selva-800',
  PUBLISHED: 'bg-selva-100 text-selva-800',
  COMPLETED: 'bg-selva-100 text-selva-800',
  VERIFIED: 'bg-selva-100 text-selva-800',
  EXECUTED: 'bg-selva-100 text-selva-800',
  PAID: 'bg-selva-100 text-selva-800',
  ACTIVE: 'bg-selva-100 text-selva-800',
  CLOSED: 'bg-selva-100 text-selva-800',
  PENDING_PAYMENT: 'bg-miel-100 text-[#7a5600]',
  PENDING: 'bg-miel-100 text-[#7a5600]',
  PENDING_REVIEW: 'bg-miel-100 text-[#7a5600]',
  IN_REVIEW: 'bg-miel-100 text-[#7a5600]',
  REQUESTED: 'bg-miel-100 text-[#7a5600]',
  CREATED: 'bg-miel-100 text-[#7a5600]',
  DRAFT: 'bg-arena text-pizarra',
  OPEN: 'bg-miel-100 text-[#7a5600]',
  IN_PROGRESS: 'bg-miel-100 text-[#7a5600]',
  CANCELLED: 'bg-red-50 text-coral-600',
  DECLINED: 'bg-red-50 text-coral-600',
  REJECTED: 'bg-red-50 text-coral-600',
  ERROR: 'bg-red-50 text-coral-600',
  VOIDED: 'bg-red-50 text-coral-600',
  SUSPENDED: 'bg-red-50 text-coral-600',
  OVERDUE: 'bg-red-50 text-coral-600',
  VOID: 'bg-arena text-pizarra',
  EXPIRED: 'bg-arena text-pizarra',
  ARCHIVED: 'bg-arena text-pizarra',
  HIDDEN: 'bg-arena text-pizarra',
  SCHEDULED: 'bg-anil-100 text-anil-700',
  SENT: 'bg-miel-100 text-[#7a5600]',
  FAILED: 'bg-red-50 text-coral-600',
};

const EXTRA: Record<string, string> = {
  VERIFIED: 'Verificado',
  EXECUTED: 'Ejecutado',
  PAID: 'Pagada',
  ACTIVE: 'Activa',
  REQUESTED: 'Solicitado',
  OPEN: 'Abierto',
  IN_PROGRESS: 'En gestión',
  CLOSED: 'Cerrado',
  HIDDEN: 'Oculta',
  PENDING: 'Pendiente',
};

/** Los negocios y sus cuotas reutilizan códigos (ACTIVE, PAID…) con otro significado: se rotulan aparte. */
export type StatusKind = 'business' | 'invoice' | 'payout' | 'payoutAccount' | 'event';
const BY_KIND: Record<StatusKind, Record<string, string>> = {
  business: LABELS.businessStatus,
  invoice: LABELS.businessInvoiceStatus,
  payout: { SCHEDULED: 'Programada', SENT: 'Enviada a Wompi', PAID: 'Transferida', FAILED: 'Fallida', CANCELLED: 'Cancelada' },
  payoutAccount: { PENDING_REVIEW: 'En revisión', VERIFIED: 'Verificada', REJECTED: 'Rechazada' },
  event: { PENDING: 'En revisión', PUBLISHED: 'Publicado', REJECTED: 'Rechazado', CANCELLED: 'Cancelado' },
};

export function statusLabel(status: string, kind?: StatusKind) {
  return (
    (kind ? BY_KIND[kind][status] : undefined) ??
    (LABELS.bookingStatus as Record<string, string>)[status] ??
    (LABELS.paymentStatus as Record<string, string>)[status] ??
    (LABELS.serviceStatus as Record<string, string>)[status] ??
    (LABELS.providerStatus as Record<string, string>)[status] ??
    EXTRA[status] ??
    status
  );
}

export function StatusBadge({ status, kind, className }: { status: string; kind?: StatusKind; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONES[status] ?? 'bg-arena text-pizarra', className)}>
      {statusLabel(status, kind)}
    </span>
  );
}
