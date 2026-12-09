import { DISBURSEMENT_STATUS_LABELS } from '@travelcol/contracts';
import { formatCOP, formatDate } from '@/lib/format';
import type { DisbursementView } from '@/lib/types';

const COLOR: Record<string, string> = {
  PAID: 'bg-selva-50 text-selva-900', SENT: 'bg-anil-100 text-anil-700', QUEUED: 'bg-anil-100 text-anil-700', MANUAL: 'bg-miel-100 text-tinta',
  WAITING_ACCOUNT: 'bg-naranja-100 text-naranja-800', FAILED: 'bg-coral-600/10 text-coral-600', CANCELLED: 'bg-gray-100 text-pizarra',
};

export function EstadoPago({ estado }: { estado: DisbursementView['status'] }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLOR[estado] ?? ''}`}>{DISBURSEMENT_STATUS_LABELS[estado]}</span>;
}

/** Historial de pagos que TravelCol le ha hecho (o le debe) al dueño. */
export function HistorialPagos({ pagos, conCosto }: { pagos: DisbursementView[]; conCosto?: boolean }) {
  if (!pagos.length) return <p className="card p-6 text-sm text-pizarra">Aún no tienes pagos. Apenas se apruebe una venta aparecerá aquí.</p>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-pizarra">
          <tr><th className="p-3">Fecha</th><th className="p-3">Referencia</th>{conCosto && <th className="p-3 text-right">Venta</th>}{conCosto && <th className="p-3 text-right">Costo Wompi</th>}<th className="p-3 text-right">Te pagamos</th><th className="p-3">Estado</th></tr>
        </thead>
        <tbody>
          {pagos.map((p) => (
            <tr key={p.id} className="border-t border-naranja-100/70">
              <td className="p-3">{formatDate(p.paidAt ?? p.createdAt)}</td>
              <td className="p-3 font-mono text-xs">{p.manualReference ?? p.reference}{p.bankName && <span className="block font-sans text-pizarra">{p.bankName} ···{p.accountLast4}</span>}</td>
              {conCosto && <td className="p-3 text-right font-mono">{formatCOP(p.grossCop)}</td>}
              {conCosto && <td className="p-3 text-right font-mono text-pizarra">−{formatCOP(p.feeCop)}</td>}
              <td className="p-3 text-right font-mono font-semibold">{formatCOP(p.amountCop)}</td>
              <td className="p-3"><EstadoPago estado={p.status} />{p.status === 'FAILED' && p.lastError && <span className="mt-1 block text-xs text-coral-600">{p.lastError}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AvisoModo({ automatic, release }: { automatic: boolean; release: 'INMEDIATO' | 'DESPUES_DEL_SERVICIO' }) {
  return (
    <ul className="mb-6 grid gap-2 text-sm sm:grid-cols-3">
      <li className="card p-4"><strong className="block text-selva-900">1. Registra tu cuenta</strong>Banco, Nequi o Daviplata a tu nombre. La verificamos una sola vez.</li>
      <li className="card p-4"><strong className="block text-selva-900">2. Vendes</strong>{release === 'INMEDIATO' ? 'Apenas Wompi aprueba el pago del cliente, enviamos tu parte.' : 'Enviamos tu parte el día del servicio.'}</li>
      <li className="card p-4"><strong className="block text-selva-900">3. Recibes</strong>{automatic ? 'A Bancolombia, Nequi y Daviplata suele llegar en minutos; a otros bancos, en el siguiente ciclo ACH (máx. 24 h hábiles).' : 'Por ahora la transferencia la hace el equipo de TravelCol y te avisamos con la referencia.'}</li>
    </ul>
  );
}
