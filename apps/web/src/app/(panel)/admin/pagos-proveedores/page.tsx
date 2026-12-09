import type { Metadata } from 'next';
import { PAYOUT_ACCOUNT_TYPE_LABELS } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { formatCOP, formatDate } from '@/lib/format';
import type { AdminDisbursement, AdminPayoutAccount } from '@/lib/types';
import { PanelTitle, Section, TableCard } from '@/components/panel/PanelShell';
import { ActionDialog } from '@/components/panel/ActionDialog';
import { EstadoCuenta } from '@/components/cobros/CuentaCobroForm';
import { EstadoPago } from '@/components/cobros/HistorialPagos';
import { RevelarCuenta } from '@/components/cobros/RevelarCuenta';

export const metadata: Metadata = { title: 'Pagos a proveedores', robots: { index: false } };

/** Verificación de cuentas de cobro y seguimiento de los pagos automáticos a proveedores y hoteles. */
export default async function PagosProveedoresPage() {
  const [cuentas, pagos] = await Promise.all([apiGet<AdminPayoutAccount[]>('/admin/payout-accounts'), apiGet<AdminDisbursement[]>('/admin/disbursements')]);
  const pendientes = cuentas.filter((c) => c.status === 'PENDING');
  const porTransferir = pagos.filter((p) => p.status === 'MANUAL');
  return (
    <>
      <PanelTitle title="Pagos a proveedores y hoteles">
        Cuando Wompi aprueba un cobro, la parte del proveedor o del hotel se envía sola a su cuenta verificada con Wompi Pagos a terceros. Si no hay llaves configuradas, el pago queda «Por transferir» para hacerlo a mano y registrar la referencia.
      </PanelTitle>

      <Section title={`Cuentas por verificar (${pendientes.length})`}>
        <TableCard>
          <thead><tr><th>Dueño</th><th>Cuenta</th><th>Titular</th><th>Estado</th><th className="text-right">Acción</th></tr></thead>
          <tbody>
            {cuentas.map((c) => (
              <tr key={c.id}>
                <td>{c.owner.name}<span className="block text-xs text-pizarra">{c.owner.kind === 'PROVIDER' ? `Proveedor · ${c.owner.legalName} · NIT ${c.owner.taxId}` : 'Negocio'} · {c.owner.user.fullName}</span></td>
                <td>{c.bankName} ···{c.accountLast4}<span className="block text-xs text-pizarra">{PAYOUT_ACCOUNT_TYPE_LABELS[c.accountType]}</span>{c.status === 'PENDING' && <RevelarCuenta id={c.id} />}</td>
                <td>{c.holderName}<span className="block text-xs text-pizarra">{c.personType === 'JURIDICA' ? 'Empresa' : 'Persona'} · {c.legalIdType} ···{c.legalIdLast4}</span></td>
                <td><EstadoCuenta estado={c.status} /><span className="block text-xs text-pizarra">{formatDate(c.updatedAt)}</span></td>
                <td className="text-right">
                  {c.status === 'PENDING' && (
                    <div className="flex justify-end gap-2">
                      <ActionDialog label="Verificar" variant="primary" title={`Verificar la cuenta de ${c.owner.name}`} description="Confirma que el titular coincide con el proveedor o negocio (RUT, cédula o certificado bancario). Los pagos pendientes saldrán en la siguiente ronda." endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'VERIFIED' }} fields={[{ name: 'notes', label: 'Notas (opcional)', type: 'textarea' }]} submitLabel="Verificar" />
                      <ActionDialog label="Rechazar" variant="danger" title="Rechazar la cuenta" description="El dueño recibe el motivo y debe registrar otra cuenta." endpoint={`/admin/payout-accounts/${c.id}/review`} fixed={{ decision: 'REJECTED' }} fields={[{ name: 'notes', label: 'Motivo', type: 'textarea', required: true }]} submitLabel="Rechazar" />
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!cuentas.length && <tr><td colSpan={5} className="text-pizarra">Aún no hay cuentas de cobro registradas.</td></tr>}
          </tbody>
        </TableCard>
      </Section>

      <Section title={`Pagos (${porTransferir.length} por transferir)`}>
        <TableCard>
          <thead><tr><th>Fecha</th><th>Para</th><th>Reserva</th><th className="text-right">Monto</th><th>Destino</th><th>Estado</th><th className="text-right">Acción</th></tr></thead>
          <tbody>
            {pagos.map((p) => (
              <tr key={p.id}>
                <td>{formatDate(p.createdAt)}<span className="block font-mono text-xs text-pizarra">{p.reference}</span></td>
                <td>{p.owner}<span className="block text-xs text-pizarra">{p.kind === 'EXPERIENCIA' ? 'Experiencia' : 'Hospedaje'}</span></td>
                <td className="font-mono text-xs">{p.bookingCode}</td>
                <td className="text-right font-mono font-semibold">{formatCOP(p.amountCop)}{p.feeCop > 0 && <span className="block text-xs font-normal text-pizarra">Wompi −{formatCOP(p.feeCop)}</span>}</td>
                <td className="text-xs">{p.bankName ? `${p.bankName} ···${p.accountLast4}` : '—'}</td>
                <td><EstadoPago estado={p.status} />{p.lastError && <span className="block max-w-56 text-xs text-coral-600">{p.lastError}</span>}{p.manualReference && <span className="block font-mono text-xs">{p.manualReference}</span>}</td>
                <td className="text-right">
                  {p.status === 'MANUAL' && (
                    <ActionDialog label="Registrar transferencia" variant="primary" title="Registrar la transferencia" description={`Confirma que transferiste ${formatCOP(p.amountCop)} a ${p.owner} (${p.bankName} ···${p.accountLast4}).`} endpoint={`/admin/disbursements/${p.id}/paid`} fields={[{ name: 'reference', label: 'Referencia de la transferencia', required: true }]} submitLabel="Registrar" />
                  )}
                  {(p.status === 'FAILED' || p.status === 'WAITING_ACCOUNT') && (
                    <ActionDialog label="Reintentar" title="Reintentar el pago" description="Se vuelve a calcular y se envía en la siguiente ronda (cada minuto)." endpoint={`/admin/disbursements/${p.id}/retry`} submitLabel="Reintentar" />
                  )}
                </td>
              </tr>
            ))}
            {!pagos.length && <tr><td colSpan={7} className="text-pizarra">Aún no hay pagos.</td></tr>}
          </tbody>
        </TableCard>
      </Section>
    </>
  );
}
