'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Banknote, Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { formatCOP, formatDate } from '@/lib/format';
import { FormAlert } from '@/components/forms/Field';
import { StatusBadge } from '@/components/ui/StatusBadge';

type Metodo = 'BANK' | 'NEQUI' | 'DAVIPLATA';
interface Banco { id: string; name: string }
interface Cuenta {
  id: string; method: Metodo; bankId: string; bankName: string; accountType: string; accountLast4: string;
  holderName: string; legalIdType: string; email: string; status: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED'; reviewNotes: string | null; updatedAt: string;
}
interface Transferencia {
  id: string; reference: string; amountCop: number; feeCop: number; status: string; dueAt: string; paidAt: string | null; failureReason: string | null;
  lodgingBooking: { code: string } | null;
}
interface Respuesta { account: Cuenta | null; driver: 'disabled' | 'wompi'; timing: string; payouts: Transferencia[] }

const MOMENTO: Record<string, string> = {
  AFTER_SERVICE: 'al día siguiente de la experiencia o de la llegada del huésped',
  ON_APPROVAL: 'apenas se aprueba el pago del cliente',
  AFTER_CANCEL_WINDOW: 'cuando se cierra el plazo de cancelación con reembolso',
};
const METODOS: Array<{ v: Metodo; label: string; icon: typeof Banknote }> = [
  { v: 'BANK', label: 'Cuenta bancaria', icon: Banknote },
  { v: 'NEQUI', label: 'Nequi', icon: Smartphone },
  { v: 'DAVIPLATA', label: 'Daviplata', icon: Smartphone },
];
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/**
 * "Dónde recibir mis pagos": cuenta bancaria, Nequi o Daviplata a la que TravelCol transfiere las ventas
 * con Wompi Pagos a terceros. `base` es la ruta de la API (/providers/me/payout-account o
 * /me/businesses/:id/payout-account). Los números completos nunca vuelven al navegador.
 */
export function CuentaDePagos({ base, quien = 'tu negocio' }: { base: string; quien?: string }) {
  const [data, setData] = useState<Respuesta | null>(null);
  const [bancos, setBancos] = useState<Banco[]>([]);
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [metodo, setMetodo] = useState<Metodo>('BANK');
  const [bankId, setBankId] = useState('');

  const cargar = useCallback(
    () =>
      Promise.all([api<Respuesta>(base), api<Banco[]>('/payouts/banks')])
        .then(([r, b]) => {
          setData(r);
          setBancos(b);
          if (r.account) {
            setMetodo(r.account.method);
            setBankId(r.account.bankId);
          }
          setEditando(!r.account);
        })
        .catch((e: Error) => setError(e.message)),
    [base],
  );
  useEffect(() => { void cargar(); }, [cargar]);

  // Nequi y Daviplata son billeteras: el "banco" es la propia billetera.
  const billetera = useMemo(() => (metodo === 'BANK' ? null : bancos.find((b) => norm(b.name).includes(norm(metodo === 'NEQUI' ? 'Nequi' : 'Daviplata'))) ?? null), [metodo, bancos]);
  const bancosCuenta = useMemo(() => bancos.filter((b) => !/nequi|daviplata/i.test(b.name)), [bancos]);

  const guardar = async (form: HTMLFormElement) => {
    const f = new FormData(form);
    const banco = billetera ?? bancos.find((b) => b.id === bankId);
    setError(null);
    setErrores({});
    setOk(false);
    if (!banco) {
      setErrores({ bankId: 'Elige tu banco' });
      return;
    }
    setGuardando(true);
    try {
      await api(base, {
        method: 'PUT',
        body: {
          method: metodo,
          bankId: banco.id,
          bankName: banco.name,
          accountType: metodo === 'BANK' ? f.get('accountType') : 'AHORROS',
          accountNumber: String(f.get('accountNumber') ?? ''),
          holderName: String(f.get('holderName') ?? ''),
          legalIdType: f.get('legalIdType'),
          legalId: String(f.get('legalId') ?? ''),
          email: String(f.get('email') ?? ''),
        },
      });
      setOk(true);
      await cargar();
    } catch (e) {
      if (e instanceof ClientApiError && e.fieldErrors.length) setErrores(Object.fromEntries(e.fieldErrors.map((x) => [x.path, x.message])));
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const a = data?.account;
  return (
    <section className="card p-6" aria-labelledby="cuenta-pagos" data-testid="cuenta-de-pagos">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2 id="cuenta-pagos" className="text-lg font-semibold text-selva-900">Dónde recibir mis pagos</h2>
          <p className="mt-1 text-sm text-pizarra">
            El cliente paga con el medio que prefiera. Cuando la venta queda firme, TravelCol transfiere el dinero de {quien} a esta cuenta con Wompi
            {data ? `, ${MOMENTO[data.timing] ?? ''}` : ''}.
          </p>
        </div>
        {a && <StatusBadge status={a.status} kind="payoutAccount" />}
      </div>

      {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
      {ok && <div className="mt-3"><FormAlert kind="success">Guardamos tu cuenta. La revisamos antes de enviarte transferencias y te avisamos por correo.</FormAlert></div>}
      {data?.driver === 'disabled' && (
        <p className="mt-3 rounded-xl bg-miel-50 p-3 text-xs text-tinta/80">Mientras activamos los pagos automáticos con Wompi, la administración te transfiere a esta misma cuenta y registra cada pago aquí.</p>
      )}

      {!data ? (
        <p className="mt-4 text-sm text-pizarra">Cargando…</p>
      ) : a && !editando ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-crema p-4">
          <div className="text-sm">
            <p className="font-semibold text-selva-900">{a.bankName} · {a.method === 'BANK' ? `Cuenta de ${a.accountType.toLowerCase()}` : 'Billetera'} ****{a.accountLast4}</p>
            <p className="text-pizarra">Titular: {a.holderName} ({a.legalIdType}) · Avisos a {a.email}</p>
            {a.status === 'REJECTED' && a.reviewNotes && <p className="mt-1 text-coral-600">Motivo: {a.reviewNotes}</p>}
          </div>
          <button type="button" className="btn-ghost" onClick={() => setEditando(true)}>Cambiar cuenta</button>
        </div>
      ) : (
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void guardar(e.currentTarget); }} noValidate>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium text-tinta">¿Cómo quieres recibir?</legend>
            <div className="flex flex-wrap gap-2">
              {METODOS.map((m) => (
                <label key={m.v} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${metodo === m.v ? 'border-naranja-500 bg-naranja-50 text-tinta' : 'border-selva-900/15 bg-white hover:border-naranja-300'}`}>
                  <input type="radio" name="method" value={m.v} checked={metodo === m.v} onChange={() => setMetodo(m.v)} className="sr-only" />
                  <m.icon className="h-4 w-4 text-naranja-600" aria-hidden />{m.label}
                </label>
              ))}
            </div>
          </fieldset>
          {metodo === 'BANK' && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-tinta">Banco</span>
                <select className="input" value={bankId} onChange={(e) => setBankId(e.target.value)} required aria-invalid={!!errores.bankId}>
                  <option value="">Elige tu banco</option>
                  {bancosCuenta.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                {errores.bankId && <span className="mt-1 block text-xs text-coral-600">{errores.bankId}</span>}
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-tinta">Tipo de cuenta</span>
                <select name="accountType" className="input" defaultValue={a?.accountType ?? 'AHORROS'}>
                  <option value="AHORROS">Ahorros</option>
                  <option value="CORRIENTE">Corriente</option>
                </select>
              </label>
            </>
          )}
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">{metodo === 'BANK' ? 'Número de cuenta' : `Celular registrado en ${metodo === 'NEQUI' ? 'Nequi' : 'Daviplata'}`}</span>
            <input name="accountNumber" className="input" inputMode="numeric" autoComplete="off" required placeholder={metodo === 'BANK' ? 'Solo números' : '3001234567'} aria-invalid={!!errores.accountNumber} />
            {errores.accountNumber && <span className="mt-1 block text-xs text-coral-600">{errores.accountNumber}</span>}
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">Titular de la cuenta</span>
            <input name="holderName" className="input" required defaultValue={a?.holderName} autoComplete="name" aria-invalid={!!errores.holderName} />
          </label>
          <div className="grid grid-cols-[7rem_1fr] gap-2 text-sm">
            <label>
              <span className="mb-1 block font-medium text-tinta">Documento</span>
              <select name="legalIdType" className="input" defaultValue={a?.legalIdType ?? 'CC'}>
                <option value="CC">CC</option><option value="NIT">NIT</option><option value="CE">CE</option><option value="PP">Pasaporte</option>
              </select>
            </label>
            <label>
              <span className="mb-1 block font-medium text-tinta">Número</span>
              <input name="legalId" className="input" required autoComplete="off" aria-invalid={!!errores.legalId} />
              {errores.legalId && <span className="mt-1 block text-xs text-coral-600">{errores.legalId}</span>}
            </label>
          </div>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">Correo para avisos de pago</span>
            <input name="email" type="email" className="input" required defaultValue={a?.email} autoComplete="email" aria-invalid={!!errores.email} />
          </label>
          <p className="flex items-start gap-2 text-xs text-pizarra sm:col-span-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-selva-700" aria-hidden />
            Guardamos el número de cuenta y el documento cifrados. La cuenta debe estar a nombre de {quien} o de su representante. Cada cambio pasa por revisión y te avisamos al correo de tu usuario.
          </p>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Guardar cuenta
            </button>
            {a && <button type="button" className="btn-ghost" onClick={() => setEditando(false)}>Cancelar</button>}
          </div>
        </form>
      )}

      {data && data.payouts.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <h3 className="mb-2 text-sm font-semibold text-selva-900">Transferencias</h3>
          <table className="w-full text-left text-sm" data-testid="transferencias">
            <thead className="text-xs text-pizarra"><tr><th className="py-1 pr-3">Referencia</th><th className="pr-3">Valor</th><th className="pr-3">Estado</th><th>Fecha</th></tr></thead>
            <tbody>
              {data.payouts.map((p) => (
                <tr key={p.id} className="border-t border-selva-900/5">
                  <td className="py-2 pr-3 font-mono text-xs">{p.reference}{p.lodgingBooking && <span className="block text-pizarra">Reserva {p.lodgingBooking.code}</span>}</td>
                  <td className="pr-3 font-semibold">{formatCOP(p.amountCop)}{p.feeCop > 0 && <span className="block text-xs font-normal text-pizarra">Costo Wompi: {formatCOP(p.feeCop)}</span>}</td>
                  <td className="pr-3"><StatusBadge status={p.status} kind="payout" />{p.failureReason && <span className="block text-xs text-coral-600">{p.failureReason}</span>}</td>
                  <td>{formatDate(p.paidAt ?? p.dueAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
