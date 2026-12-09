import type { Metadata } from 'next';
import { apiGet } from '@/lib/api-server';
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
        <StatusTabs basePath="/admin/pagos-a-terceros?vista=cuentas" current={estado} param="estado" options={[{ value: 'PENDING_REVIEW', label: 'Por revisar' }, { value: 'VERIFIED', label: 'Verificadas' }, { value: 'REJECTED', label: 'Rechazadas' }]} />
        {cuentas.length ? (
          <div className="grid gap-4 lg:grid-cols-2" data-testid="cuentas-por-revisar">
            {cuentas.map((c) => (
              <article key={c.id} className="card p-5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-selva-900">{c.owner.name}</p>
                    <p className="text-xs text-pizarra">{c.owner.kind === 'provider' ? `Proveedor · ${c.owner.legalName} · NIT ${c.owner.taxId}` : 'Negocio del directorio'}</p>
                  </div>
                  <StatusBadge status={c.status} kind="payoutAccount" />
                </div>
                <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1">
                  <dt className="text-pizarra">Recibe en</dt><dd>{c.bankName} · {c.method === 'BANK' ? c.accountType.toLowerCase() : 'billetera'} ****{c.accountLast4}</dd>
                  <dt className="text-pizarra">Titular</dt><dd>{c.holderName}</dd>
                  <dt className="text-pizarra">Documento</dt><dd className="font-mono">{c.legalIdType} {c.legalId}</dd>
                  <dt className="text-pizarra">Correo</dt><dd>{c.email}</dd>
                  <dt className="text-pizarra">Actualizada</dt><dd>{formatDateTime(c.updatedAt)}</dd>
                </dl>
                {c.reviewNotes && <p className="mt-2 text-xs text-coral-600">Nota: {c.reviewNotes}</p>}
                {esAdmin && c.status === 'PENDING_REVIEW' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionDialog label="Verificar" variant="primary" title={`Verificar la cuenta de ${c.owner.name}`}
                      description="Confirma que el titular y el documento coinciden con el RUT, la cámara de comercio o la cédula del representante. Desde ahora sus ventas se transfieren a esta cuenta."
                      endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'VERIFY' }} submitLabel="Verificar" />
                    <ActionDialog label="Rechazar" variant="danger" title={`Rechazar la cuenta de ${c.owner.name}`}
                      endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'REJECT' }}
                      fields={[{ name: 'notes', label: 'Motivo (lo verá el dueño)', type: 'textarea', required: true }]} submitLabel="Rechazar" />
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No hay cuentas en este estado">Cuando un negocio o proveedor registre o cambie su cuenta de pagos aparecerá aquí.</EmptyState>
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
      <StatusTabs basePath="/admin/pagos-a-terceros?vista=transferencias" current={estado} param="estado" options={[{ value: 'SCHEDULED', label: 'Programadas' }, { value: 'SENT', label: 'Enviadas' }, { value: 'PAID', label: 'Transferidas' }, { value: 'FAILED', label: 'Fallidas' }]} />
      {pagos.length > 0 && <p className="mb-3 text-sm text-pizarra">Total: <strong className="text-selva-900">{formatCOP(total)}</strong> en {pagos.length} transferencia(s).</p>}
      {pagos.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm" data-testid="transferencias-admin">
            <thead className="bg-arena/60 text-left text-xs text-pizarra">
              <tr><th className="px-4 py-2 font-medium">Referencia</th><th className="px-2 font-medium">Para</th><th className="px-2 font-medium">Valor</th><th className="px-2 font-medium">Estado</th><th className="px-2 font-medium">Fechas</th><th className="px-4" /></tr>
            </thead>
            <tbody>
              {pagos.map((p) => (
                <tr key={p.id} className="border-t border-selva-900/5 align-top">
                  <td className="px-4 py-3 font-mono text-xs">{p.reference}<p className="text-pizarra">{p.kind === 'LODGING' ? `Hospedaje ${p.bookingCode ?? ''}` : 'Liquidación de experiencias'}</p></td>
                  <td className="px-2 py-3">{p.payee.name}<p className="text-xs text-pizarra">{p.payee.bankName} ****{p.payee.last4}</p></td>
                  <td className="px-2 py-3 font-semibold">{formatCOP(p.amountCop)}{p.feeCop > 0 && <p className="text-xs font-normal text-pizarra">Costo pasarela {formatCOP(p.feeCop)}</p>}</td>
                  <td className="px-2 py-3"><StatusBadge status={p.status} kind="payout" />{p.failureReason && <p className="mt-1 max-w-xs text-xs text-coral-600">{p.failureReason}</p>}{p.attempts > 0 && <p className="text-xs text-pizarra">Intentos: {p.attempts}</p>}</td>
                  <td className="px-2 py-3 text-xs text-pizarra">Desde {formatDateTime(p.dueAt)}{p.paidAt && <p>Pagada {formatDateTime(p.paidAt)}</p>}</td>
                  <td className="space-y-2 px-4 py-3 text-right">
                    {esAdmin && p.status === 'FAILED' && (
                      <ActionDialog label="Reintentar" variant="primary" title={`Reintentar ${p.reference}`} description="Vuelve a enviarla a Wompi en la próxima vuelta (cada 5 minutos). Corrige antes la cuenta si el motivo fue un dato errado." endpoint={`/admin/payouts/${p.id}/retry`} submitLabel="Reintentar" />
                    )}
                    {esAdmin && (p.status === 'SCHEDULED' || p.status === 'FAILED') && (
                      <ActionDialog label="Registrar a mano" variant="ghost" title={`Transferencia manual de ${p.reference}`}
                        description={`Úsalo solo si transferiste ${formatCOP(p.amountCop)} por fuera de Wompi (por ejemplo desde la banca empresarial). Queda como pagada y no se enviará a Wompi.`}
                        endpoint={`/admin/payouts/${p.id}/manual`} fields={[{ name: 'reference', label: 'Referencia de la transferencia', required: true }]} submitLabel="Registrar" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin transferencias en este estado">Se crean solas cuando una venta queda firme y el negocio o proveedor tiene su cuenta verificada.</EmptyState>
      )}
    </>
  );
}

function Encabezado({ vista }: { vista: 'cuentas' | 'transferencias' }) {
  return (
    <>
      <PanelTitle title="Pago a terceros">
        El cliente paga con Wompi o PayPal; cuando la venta queda firme, TravelCol transfiere a la cuenta del negocio o proveedor con Wompi Pagos a terceros. Experiencias: ventas menos comisión. Hospedaje: total menos el costo de la pasarela.
      </PanelTitle>
      <nav aria-label="Secciones" className="mb-2 border-b border-selva-900/10 pb-2">
        <StatusTabs basePath="/admin/pagos-a-terceros" current={vista} param="vista" options={[{ value: 'cuentas', label: 'Cuentas de pago' }, { value: 'transferencias', label: 'Transferencias' }]} />
      </nav>
    </>
  );
}
