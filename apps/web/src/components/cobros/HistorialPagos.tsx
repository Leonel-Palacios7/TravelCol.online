import { DISBURSEMENT_STATUS_LABELS } from '@travelcol/contracts';
import { formatCOP, formatDate } from '@/lib/format';
import type { DisbursementView } from '@/lib/types';

import { getT, getIdioma } from '@/lib/i18n/server';
const COLOR: Record<string, string> = {
  PAID: 'bg-selva-50 text-selva-900', SENT: 'bg-anil-100 text-anil-700', QUEUED: 'bg-anil-100 text-anil-700', MANUAL: 'bg-miel-100 text-tinta',
  WAITING_ACCOUNT: 'bg-naranja-100 text-naranja-800', FAILED: 'bg-coral-600/10 text-coral-600', CANCELLED: 'bg-gray-100 text-pizarra',
};

export async function EstadoPago({ estado }: { estado: DisbursementView['status'] }) {
  const t = await getT();
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLOR[estado] ?? ''}`}>{t(DISBURSEMENT_STATUS_LABELS[estado] ?? estado)}</span>;
}

/** Historial de pagos que TravelCol le ha hecho (o le debe) al dueño. */
export async function HistorialPagos({ pagos, conCosto }: { pagos: DisbursementView[]; conCosto?: boolean }) {
  const idioma = await getIdioma();
  const t = await getT();
  if (!pagos.length) return <p className="card p-6 text-sm text-pizarra">{t('Aún no tienes pagos. Apenas se apruebe una venta aparecerá aquí.')}</p>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-pizarra">
          <tr><th className="p-3">{t('Fecha')}</th><th className="p-3">{t('Referencia')}</th>{conCosto && <th className="p-3 text-right">{t('Venta')}</th>}{conCosto && <th className="p-3 text-right">{t('Costo Wompi')}</th>}<th className="p-3 text-right">{t('Te pagamos')}</th><th className="p-3">{t('Estado')}</th></tr>
        </thead>
        <tbody>
          {pagos.map((p) => (
            <tr key={p.id} className="border-t border-naranja-100/70">
              <td className="p-3">{formatDate(p.paidAt ?? p.createdAt, idioma)}</td>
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

export async function AvisoModo({ automatic, release }: { automatic: boolean; release: 'INMEDIATO' | 'DESPUES_DEL_SERVICIO' }) {
  const t = await getT();
  return (
    <ul className="mb-6 grid gap-2 text-sm sm:grid-cols-3">
      <li className="card p-4"><strong className="block text-selva-900">{t('1. Registra tu cuenta')}</strong>{t('Banco, Nequi o Daviplata a tu nombre. La verificamos una sola vez.')}</li>
      <li className="card p-4"><strong className="block text-selva-900">2. Vendes</strong>{release === 'INMEDIATO' ? t('Apenas Wompi aprueba el pago del cliente, enviamos tu parte.') : t('Enviamos tu parte el día del servicio.')}</li>
      <li className="card p-4"><strong className="block text-selva-900">3. Recibes</strong>{automatic ? t('A Bancolombia, Nequi y Daviplata suele llegar en minutos; a otros bancos, en el siguiente ciclo ACH (máx. 24 h hábiles).') : t('Por ahora la transferencia la hace el equipo de TravelCol y te avisamos con la referencia.')}</li>
    </ul>
  );
}
