import Link from 'next/link';
import { labelsFor, PAYMENT_STATUSES } from '@travelcol/contracts';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDateTime } from '@/lib/format';
import { PanelTitle, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface PaymentRow {
  id: string; reference: string; status: string; amountCop: number; environment: string; providerTransactionId: string | null; paymentMethodType: string | null;
  statusMessage: string | null; createdAt: string; approvedAt: string | null; booking: { id: string; code: string; status: string; needsAttention: boolean }; _count: { webhookEvents: number };
}
interface EventRow { id: string; eventType: string; signatureValid: boolean; transactionId: string | null; reference: string | null; reportedStatus: string | null; processingResult: string | null; receivedAt: string }


export default async function PagosAdmin({ searchParams }: { searchParams: Promise<{ tab?: string; status?: string; page?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const RESULT: Record<string, string> = {
    PROCESSED: 'Procesado', DUPLICATE: 'Duplicado', INVALID_SIGNATURE: tr("Firma inválida", "Invalid signature"), UNKNOWN_REFERENCE: tr("Referencia desconocida", "Unknown reference"),
    MISMATCH: tr("Monto o moneda no coinciden", "Amount or currency mismatch"), IGNORED_EVENT: tr("Evento ignorado", "Event ignored"), STALE: tr("Fuera de orden (sin efecto)", "Out of order (no effect)"), NOT_VERIFIABLE: tr("No verificable", "Not verifiable"),
  };
  const sp = await searchParams;
  const tab = sp.tab === 'eventos' ? 'eventos' : 'pagos';
  const tabs = (
    <div className="mb-4 flex gap-2">
      <Link href="/admin/pagos" className={`rounded-full px-3.5 py-1.5 text-sm ${tab === 'pagos' ? 'bg-naranja-500 text-tinta' : 'bg-white shadow-tarjeta'}`}>{tr("Intentos de pago", "Payment attempts")}</Link>
      <Link href="/admin/pagos?tab=eventos" className={`rounded-full px-3.5 py-1.5 text-sm ${tab === 'eventos' ? 'bg-naranja-500 text-tinta' : 'bg-white shadow-tarjeta'}`}>{tr("Eventos de webhook", "Webhook events")}</Link>
    </div>
  );
  if (tab === 'eventos') {
    const ev = await apiGet<{ items: EventRow[]; total: number; page: number; pageSize: number }>(`/admin/webhook-events?page=${sp.page ?? 1}`);
    return (
      <>
        <PanelTitle title={tr("Pagos y webhooks", "Payments and webhooks")}>{tr("Cada evento recibido de Wompi se guarda una sola vez, con el resultado de validar su firma.", "Each event received from Wompi is stored once, with the result of validating its signature.")}</PanelTitle>
        {tabs}
        <TableCard>
          <thead><tr><th>{tr("Recibido", "Received")}</th><th>{tr("Evento", "Event")}</th><th>{tr("Referencia", "Reference")}</th><th>{tr("Estado informado", "Reported status")}</th><th>{tr("Firma", "Signature")}</th><th>{tr("Resultado", "Result")}</th></tr></thead>
          <tbody>
            {ev.items.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap">{formatDateTime(e.receivedAt, tr.idioma)}</td>
                <td>{e.eventType}<span className="block font-mono text-xs text-pizarra">{e.transactionId ?? '—'}</span></td>
                <td className="font-mono text-xs">{e.reference ?? '—'}</td>
                <td>{e.reportedStatus ? <StatusBadge status={e.reportedStatus} /> : '—'}</td>
                <td>{e.signatureValid ? <span className="text-selva-700">{tr("Válida", "Valid")}</span> : <span className="font-semibold text-coral-600">{tr("Inválida", "Invalid")}</span>}</td>
                <td>{e.processingResult ? (RESULT[e.processingResult.split(':')[0] ?? ''] ?? e.processingResult) : 'Pendiente'}</td>
              </tr>
            ))}
            {!ev.items.length && <tr><td colSpan={6} className="text-pizarra">{tr("Aún no se han recibido eventos.", "No events received yet.")}</td></tr>}
          </tbody>
        </TableCard>
        <Pager page={ev.page} pageSize={ev.pageSize} total={ev.total} basePath="/admin/pagos" params={{ tab: 'eventos' }} />
      </>
    );
  }
  const status = sp.status && (PAYMENT_STATUSES as readonly string[]).includes(sp.status) ? sp.status : undefined;
  const data = await apiGet<{ items: PaymentRow[]; total: number; page: number; pageSize: number }>(`/admin/payments?page=${sp.page ?? 1}${status ? `&status=${status}` : ''}`);
  return (
    <>
      <PanelTitle title={tr("Pagos y webhooks", "Payments and webhooks")}>{tr("El estado de un pago solo cambia por un webhook con firma válida o por consulta del backend a Wompi.", "A payment’s status only changes through a webhook with a valid signature or a backend query to Wompi.")}</PanelTitle>
      {tabs}
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/pagos" className={`rounded-full px-3 py-1 text-xs ${!status ? 'bg-selva-100 font-semibold' : 'bg-white shadow-tarjeta'}`}>{tr("Todos", "All")}</Link>
        {PAYMENT_STATUSES.map((s) => <Link key={s} href={`/admin/pagos?status=${s}`} className={`rounded-full px-3 py-1 text-xs ${status === s ? 'bg-selva-100 font-semibold' : 'bg-white shadow-tarjeta'}`}>{LBL.paymentStatus[s]}</Link>)}
      </div>
      <TableCard>
        <thead><tr><th>{tr("Referencia", "Reference")}</th><th>{tr("Reserva", "Booking")}</th><th>{tr("Monto", "Amount")}</th><th>{tr("Medio", "Method")}</th><th>{tr("Ambiente", "Environment")}</th><th>{tr("Eventos", "Events")}</th><th>{tr("Estado", "Status")}</th></tr></thead>
        <tbody>
          {data.items.map((p) => (
            <tr key={p.id}>
              <td className="font-mono text-xs">{p.reference}<span className="block text-pizarra">{formatDateTime(p.createdAt, tr.idioma)}</span></td>
              <td className="font-mono text-xs">{p.booking.code}{p.booking.needsAttention && <span className="block font-sans font-semibold text-tierra-600">{tr("Requiere atención", "Needs attention")}</span>}</td>
              <td>{formatCOP(p.amountCop)}</td>
              <td>{p.paymentMethodType ?? '—'}</td>
              <td>{p.environment === 'SANDBOX' ? 'Sandbox' : tr("Producción", "Production")}</td>
              <td>{p._count.webhookEvents}</td>
              <td><StatusBadge status={p.status} />{p.statusMessage && <span className="block text-xs text-pizarra">{p.statusMessage}</span>}</td>
            </tr>
          ))}
          {!data.items.length && <tr><td colSpan={7} className="text-pizarra">{tr("Sin pagos.", "No payments.")}</td></tr>}
        </tbody>
      </TableCard>
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/pagos" params={{ status }} />
    </>
  );
}
