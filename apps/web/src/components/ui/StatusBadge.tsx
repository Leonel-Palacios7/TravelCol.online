import { LABELS } from '@travelcol/contracts';
import { cn } from '@/lib/cn';

const TONES: Record<string, string> = {
  CONFIRMED: 'bg-ciruela-100 text-ciruela-800',
  APPROVED: 'bg-ciruela-100 text-ciruela-800',
  PUBLISHED: 'bg-ciruela-100 text-ciruela-800',
  COMPLETED: 'bg-ciruela-100 text-ciruela-800',
  VERIFIED: 'bg-ciruela-100 text-ciruela-800',
  EXECUTED: 'bg-ciruela-100 text-ciruela-800',
  PAID: 'bg-ciruela-100 text-ciruela-800',
  ACTIVE: 'bg-ciruela-100 text-ciruela-800',
  CLOSED: 'bg-ciruela-100 text-ciruela-800',
  PENDING_PAYMENT: 'bg-naranja-100 text-[#7a5600]',
  PENDING: 'bg-naranja-100 text-[#7a5600]',
  PENDING_REVIEW: 'bg-naranja-100 text-[#7a5600]',
  IN_REVIEW: 'bg-naranja-100 text-[#7a5600]',
  REQUESTED: 'bg-naranja-100 text-[#7a5600]',
  CREATED: 'bg-naranja-100 text-[#7a5600]',
  DRAFT: 'bg-arena text-pizarra',
  OPEN: 'bg-naranja-100 text-[#7a5600]',
  IN_PROGRESS: 'bg-naranja-100 text-[#7a5600]',
  CANCELLED: 'bg-red-50 text-alerta',
  DECLINED: 'bg-red-50 text-alerta',
  REJECTED: 'bg-red-50 text-alerta',
  ERROR: 'bg-red-50 text-alerta',
  VOIDED: 'bg-red-50 text-alerta',
  SUSPENDED: 'bg-red-50 text-alerta',
  EXPIRED: 'bg-arena text-pizarra',
  ARCHIVED: 'bg-arena text-pizarra',
  HIDDEN: 'bg-arena text-pizarra',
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

export function statusLabel(status: string) {
  return (
    (LABELS.bookingStatus as Record<string, string>)[status] ??
    (LABELS.paymentStatus as Record<string, string>)[status] ??
    (LABELS.serviceStatus as Record<string, string>)[status] ??
    (LABELS.providerStatus as Record<string, string>)[status] ??
    EXTRA[status] ??
    status
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONES[status] ?? 'bg-arena text-pizarra', className)}>
      {statusLabel(status)}
    </span>
  );
}
