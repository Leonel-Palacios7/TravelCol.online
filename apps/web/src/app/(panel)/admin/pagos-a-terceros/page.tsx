import type { Metadata } from 'next';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { formatCOP, formatDateTime } from '@/lib/format';
import { PanelTitle } from '@/components/panel/PanelShell';
import { StatusTabs } from '@/components/panel/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const metadata: Metadata = { title: 'Pago a terceros', robots: { index: false } };

interface CuentaAdmin {
  id: string; method: string; bankName: string; accountType: string; accountLast4: string; holderName: string; legalIdType: string; legalId: string;
  email: string; status: string; reviewNotes: string | null; updatedAt: string;
  owner: { kind: 'provider' | 'business'; name: string; legalName?: string; taxId?: string; slug?: string };
}
interface TransferenciaAdmin {
  id: string; reference: string; amountCop: number; feeCop: number; status: string; attempts: number; failureReason: string | null;
  dueAt: string; sentAt: string | null; paidAt: string | null; kind: 'LODGING' | 'SETTLEMENT'; bookingCode: string | null;
  payee: { name: string; bankName: string; last4: string; method: string };
}

/**
 * Wompi Pagos a terceros: revisión de las cuentas donde reciben negocios y proveedores, y seguimiento
 * de cada transferencia (programada, enviada, transferida o fallida).
 */
export default async function PagosATercerosPage({ searchParams }: { searchParams: Promise<{ vista?: string; estado?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/admin/pagos-a-terceros', ['ADMIN', 'SUPPORT']);
  const sp = await searchParams;
  const vista = sp.vista === 'transferencias' ? 'transferencias' : 'cuentas';
  const estadosCuenta = ['PENDING_REVIEW', 'VERIFIED', 'REJECTED'];
  const estadosPago = ['SCHEDULED', 'SENT', 'PAID', 'FAILED'];
  const esAdmin = user.role === 'ADMIN';

  if (vista === 'cuentas') {
    const estado = estadosCuenta.includes(sp.estado ?? '') ? sp.estado! : 'PENDING_REVIEW';
    const cuentas = await apiGet<CuentaAdmin[]>(`/admin/payout-accounts?status=${estado}`);
    return (
      <>
        <Encabezado vista={vista} />
        <StatusTabs basePath="/admin/pagos-a-terceros?vista=cuentas" current={estado} param="estado" options={[{ value: 'PENDING_REVIEW', label: tr("Por revisar", "To review") }, { value: 'VERIFIED', label: tr("Verificadas", "Verified") }, { value: 'REJECTED', label: tr("Rechazadas", "Rejected") }]} />
        {cuentas.length ? (
          <div className="grid gap-4 lg:grid-cols-2" data-testid="cuentas-por-revisar">
            {cuentas.map((c) => (
              <article key={c.id} className="card p-5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-selva-900">{c.owner.name}</p>
                    <p className="text-xs text-pizarra">{c.owner.kind === 'provider' ? tr(`Proveedor · ${c.owner.legalName} · NIT ${c.owner.taxId}`, `Provider · ${c.owner.legalName} · Tax ID ${c.owner.taxId}`) : tr("Negocio del directorio", "Directory business")}</p>
                  </div>
                  <StatusBadge status={c.status} kind="payoutAccount" />
                </div>
                <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1">
                  <dt className="text-pizarra">{tr("Recibe en", "Receives at")}</dt><dd>{c.bankName} · {c.method === 'BANK' ? c.accountType.toLowerCase() : 'billetera'} ****{c.accountLast4}</dd>
                  <dt className="text-pizarra">{tr("Titular", "Holder")}</dt><dd>{c.holderName}</dd>
                  <dt className="text-pizarra">{tr("Documento", "ID document")}</dt><dd className="font-mono">{c.legalIdType} {c.legalId}</dd>
                  <dt className="text-pizarra">{tr("Correo", "Email")}</dt><dd>{c.email}</dd>
                  <dt className="text-pizarra">{tr("Actualizada", "Updated")}</dt><dd>{formatDateTime(c.updatedAt, tr.idioma)}</dd>
                </dl>
                {c.reviewNotes && <p className="mt-2 text-xs text-coral-600">{tr("Nota:", "Note:")} {c.reviewNotes}</p>}
                {esAdmin && c.status === 'PENDING_REVIEW' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionDialog label={tr("Verificar", "Verify")} variant="primary" title={`Verificar la cuenta de ${c.owner.name}`}
                      description={tr("Confirma que el titular y el documento coinciden con el RUT, la cámara de comercio o la cédula del representante. Desde ahora sus ventas se transfieren a esta cuenta.", "Confirm that the holder and ID match the RUT, chamber of commerce or the representative’s ID. From now on its sales are transferred to this account.")}
                      endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'VERIFY' }} submitLabel={tr("Verificar", "Verify")} />
                    <ActionDialog label={tr("Rechazar", "Reject")} variant="danger" title={`Rechazar la cuenta de ${c.owner.name}`}
                      endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'REJECT' }}
                      fields={[{ name: 'notes', label: tr("Motivo (lo verá el dueño)", "Reason (the owner will see it)"), type: 'textarea', required: true }]} submitLabel={tr("Rechazar", "Reject")} />
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={tr("No hay cuentas en este estado", "No accounts with this status")}>{tr("Cuando un negocio o proveedor registre o cambie su cuenta de pagos aparecerá aquí.", "When a business or provider registers or changes its payout account, it will appear here.")}</EmptyState>
        )}
      </>
    );
  }

  const estado = estadosPago.includes(sp.estado ?? '') ? sp.estado! : 'SCHEDULED';
  const pagos = await apiGet<TransferenciaAdmin[]>(`/admin/payouts?status=${estado}`);
  const total = pagos.reduce((s, p) => s + p.amountCop, 0);
  return (
    <>
      <Encabezado vista={vista} />
      <StatusTabs basePath="/admin/pagos-a-terceros?vista=transferencias" current={estado} param="estado" options={[{ value: 'SCHEDULED', label: tr("Programadas", "Scheduled") }, { value: 'SENT', label: tr("Enviadas", "Sent") }, { value: 'PAID', label: tr("Transferidas", "Transferred") }, { value: 'FAILED', label: tr("Fallidas", "Failed") }]} />
      {pagos.length > 0 && <p className="mb-3 text-sm text-pizarra">{tr("Total:", "Total:")} <strong className="text-selva-900">{formatCOP(total)}</strong> en {pagos.length} {tr("transferencia(s).", "transfer(s).")}</p>}
      {pagos.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm" data-testid="transferencias-admin">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr><th className="px-4 py-2 font-medium">{tr("Referencia", "Reference")}</th><th className="px-2 font-medium">Para</th><th className="px-2 font-medium">{tr("Valor", "Amount")}</th><th className="px-2 font-medium">{tr("Estado", "Status")}</th><th className="px-2 font-medium">{tr("Fechas", "Dates")}</th><th className="px-4" /></tr>
            </thead>
            <tbody>
              {pagos.map((p) => (
                <tr key={p.id} className="border-t border-selva-900/5 align-top">
                  <td className="px-4 py-3 font-mono text-xs">{p.reference}<p className="text-pizarra">{p.kind === 'LODGING' ? `Hospedaje ${p.bookingCode ?? ''}` : tr("Liquidación de experiencias", "Experience payouts")}</p></td>
                  <td className="px-2 py-3">{p.payee.name}<p className="text-xs text-pizarra">{p.payee.bankName} ****{p.payee.last4}</p></td>
                  <td className="px-2 py-3 font-semibold">{formatCOP(p.amountCop)}{p.feeCop > 0 && <p className="text-xs font-normal text-pizarra">{tr("Costo pasarela", "Gateway fee")} {formatCOP(p.feeCop)}</p>}</td>
                  <td className="px-2 py-3"><StatusBadge status={p.status} kind="payout" />{p.failureReason && <p className="mt-1 max-w-xs text-xs text-coral-600">{p.failureReason}</p>}{p.attempts > 0 && <p className="text-xs text-pizarra">{tr("Intentos:", "Attempts:")} {p.attempts}</p>}</td>
                  <td className="px-2 py-3 text-xs text-pizarra">{tr("Desde", "From")} {formatDateTime(p.dueAt, tr.idioma)}{p.paidAt && <p>{tr("Pagada", "Paid")} {formatDateTime(p.paidAt, tr.idioma)}</p>}</td>
                  <td className="space-y-2 px-4 py-3 text-right">
                    {esAdmin && p.status === 'FAILED' && (
                      <ActionDialog label={tr("Reintentar", "Retry")} variant="primary" title={`Reintentar ${p.reference}`} description={tr("Vuelve a enviarla a Wompi en la próxima vuelta (cada 5 minutos). Corrige antes la cuenta si el motivo fue un dato errado.", "It is sent to Wompi again on the next run (every 5 minutes). Fix the account first if the reason was wrong data.")} endpoint={`/admin/payouts/${p.id}/retry`} submitLabel={tr("Reintentar", "Retry")} />
                    )}
                    {esAdmin && (p.status === 'SCHEDULED' || p.status === 'FAILED') && (
                      <ActionDialog label={tr("Registrar a mano", "Record manually")} variant="ghost" title={`Transferencia manual de ${p.reference}`}
                        description={`Úsalo solo si transferiste ${formatCOP(p.amountCop)} por fuera de Wompi (por ejemplo desde la banca empresarial). Queda como pagada y no se enviará a Wompi.`}
                        endpoint={`/admin/payouts/${p.id}/manual`} fields={[{ name: 'reference', label: tr("Referencia de la transferencia", "Transfer reference"), required: true }]} submitLabel="Registrar" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={tr("Sin transferencias en este estado", "No transfers with this status")}>{tr("Se crean solas cuando una venta queda firme y el negocio o proveedor tiene su cuenta verificada.", "They are created automatically when a sale is final and the business or provider has a verified account.")}</EmptyState>
      )}
    </>
  );
}

async function Encabezado({ vista }: { vista: 'cuentas' | 'transferencias' }) {
  const tr = await getTr();
  return (
    <>
      <PanelTitle title={tr("Pago a terceros", "Third-party payouts")}>
        El cliente paga con Wompi o PayPal; cuando la venta queda firme, TravelCol transfiere a la cuenta del negocio o proveedor con Wompi Pagos a terceros. Experiencias: ventas menos comisión. Hospedaje: total menos el costo de la pasarela.
      </PanelTitle>
      <nav aria-label={tr("Secciones", "Sections")} className="mb-2 border-b border-selva-900/10 pb-2">
        <StatusTabs basePath="/admin/pagos-a-terceros" current={vista} param="vista" options={[{ value: 'cuentas', label: tr("Cuentas de pago", "Payout accounts") }, { value: 'transferencias', label: tr("Transferencias", "Transfers") }]} />
      </nav>
    </>
  );
}
