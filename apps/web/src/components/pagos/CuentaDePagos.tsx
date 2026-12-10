'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTr, useIdioma } from '@/lib/i18n/cliente';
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
const MOMENTO_EN: Record<string, string> = {
  AFTER_SERVICE: 'the day after the experience or the guest’s arrival',
  ON_APPROVAL: 'as soon as the customer’s payment is approved',
  AFTER_CANCEL_WINDOW: 'when the refundable cancellation window closes',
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
  const tr = useTr();
  const idioma = useIdioma();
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
      setErrores({ bankId: tr("Elige tu banco", "Choose your bank") });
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
          <h2 id="cuenta-pagos" className="text-lg font-semibold text-selva-900">{tr("Dónde recibir mis pagos", "Where to receive my payments")}</h2>
          <p className="mt-1 text-sm text-pizarra">
            {tr("El cliente paga con el medio que prefiera. Cuando la venta queda firme, TravelCol transfiere el dinero de", "The customer pays with their preferred method. Once the sale is final, TravelCol transfers the money from")} {quien} {tr("a esta cuenta con Wompi", "to this account with Wompi")}
            {data ? `, ${(idioma === 'en' ? MOMENTO_EN : MOMENTO)[data.timing] ?? ''}` : ''}.
          </p>
        </div>
        {a && <StatusBadge status={a.status} kind="payoutAccount" />}
      </div>

      {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
      {ok && <div className="mt-3"><FormAlert kind="success">{tr("Guardamos tu cuenta. La revisamos antes de enviarte transferencias y te avisamos por correo.", "We saved your account. We review it before sending you transfers and let you know by email.")}</FormAlert></div>}
      {data?.driver === 'disabled' && (
        <p className="mt-3 rounded-xl bg-miel-50 p-3 text-xs text-tinta/80">{tr("Mientras activamos los pagos automáticos con Wompi, la administración te transfiere a esta misma cuenta y registra cada pago aquí.", "While we enable automatic payments with Wompi, the administration transfers to this same account and records each payment here.")}</p>
      )}

      {!data ? (
        <p className="mt-4 text-sm text-pizarra">{tr("Cargando…", "Loading…")}</p>
      ) : a && !editando ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-crema p-4">
          <div className="text-sm">
            <p className="font-semibold text-selva-900">{a.bankName} · {a.method === 'BANK' ? `Cuenta de ${a.accountType.toLowerCase()}` : 'Billetera'} ****{a.accountLast4}</p>
            <p className="text-pizarra">{tr("Titular:", "Holder:")} {a.holderName} ({a.legalIdType}{tr(") · Avisos a", ") · Notices to")} {a.email}</p>
            {a.status === 'REJECTED' && a.reviewNotes && <p className="mt-1 text-coral-600">{tr("Motivo:", "Reason:")} {a.reviewNotes}</p>}
          </div>
          <button type="button" className="btn-ghost" onClick={() => setEditando(true)}>{tr("Cambiar cuenta", "Change account")}</button>
        </div>
      ) : (
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void guardar(e.currentTarget); }} noValidate>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium text-tinta">{tr("¿Cómo quieres recibir?", "How do you want to receive it?")}</legend>
            <div className="flex flex-wrap gap-2">
              {METODOS.map((m) => (
                <label key={m.v} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${metodo === m.v ? 'border-naranja-500 bg-naranja-50 text-tinta' : 'border-selva-900/15 bg-white hover:border-naranja-300'}`}>
                  <input type="radio" name="method" value={m.v} checked={metodo === m.v} onChange={() => setMetodo(m.v)} className="sr-only" />
                  <m.icon className="h-4 w-4 text-naranja-600" aria-hidden />{m.v === 'BANK' ? tr('Cuenta bancaria', 'Bank account') : m.label}
                </label>
              ))}
            </div>
          </fieldset>
          {metodo === 'BANK' && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-tinta">{tr("Banco", "Bank")}</span>
                <select className="input" value={bankId} onChange={(e) => setBankId(e.target.value)} required aria-invalid={!!errores.bankId}>
                  <option value="">{tr("Elige tu banco", "Choose your bank")}</option>
                  {bancosCuenta.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                {errores.bankId && <span className="mt-1 block text-xs text-coral-600">{errores.bankId}</span>}
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-tinta">{tr("Tipo de cuenta", "Account type")}</span>
                <select name="accountType" className="input" defaultValue={a?.accountType ?? 'AHORROS'}>
                  <option value="AHORROS">{tr("Ahorros", "Savings")}</option>
                  <option value="CORRIENTE">{tr("Corriente", "Checking")}</option>
                </select>
              </label>
            </>
          )}
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">{metodo === 'BANK' ? tr('Número de cuenta', 'Account number') : tr(`Celular registrado en ${metodo === 'NEQUI' ? 'Nequi' : 'Daviplata'}`, `Mobile number registered with ${metodo === 'NEQUI' ? 'Nequi' : 'Daviplata'}`)}</span>
            <input name="accountNumber" className="input" inputMode="numeric" autoComplete="off" required placeholder={metodo === 'BANK' ? 'Solo números' : '3001234567'} aria-invalid={!!errores.accountNumber} />
            {errores.accountNumber && <span className="mt-1 block text-xs text-coral-600">{errores.accountNumber}</span>}
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">{tr("Titular de la cuenta", "Account holder")}</span>
            <input name="holderName" className="input" required defaultValue={a?.holderName} autoComplete="name" aria-invalid={!!errores.holderName} />
          </label>
          <div className="grid grid-cols-[7rem_1fr] gap-2 text-sm">
            <label>
              <span className="mb-1 block font-medium text-tinta">{tr("Documento", "ID document")}</span>
              <select name="legalIdType" className="input" defaultValue={a?.legalIdType ?? 'CC'}>
                <option value="CC">CC</option><option value="NIT">NIT</option><option value="CE">CE</option><option value="PP">{tr("Pasaporte", "Passport")}</option>
              </select>
            </label>
            <label>
              <span className="mb-1 block font-medium text-tinta">{tr("Número", "Number")}</span>
              <input name="legalId" className="input" required autoComplete="off" aria-invalid={!!errores.legalId} />
              {errores.legalId && <span className="mt-1 block text-xs text-coral-600">{errores.legalId}</span>}
            </label>
          </div>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-tinta">{tr("Correo para avisos de pago", "Email for payment notices")}</span>
            <input name="email" type="email" className="input" required defaultValue={a?.email} autoComplete="email" aria-invalid={!!errores.email} />
          </label>
          <p className="flex items-start gap-2 text-xs text-pizarra sm:col-span-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-selva-700" aria-hidden />
            {tr("Guardamos el número de cuenta y el documento cifrados. La cuenta debe estar a nombre de", "We store the account number and ID encrypted. The account must be in the name of")} {quien} {tr("o de su representante. Cada cambio pasa por revisión y te avisamos al correo de tu usuario.", "or its representative. Every change is reviewed and we notify your user email.")}
          </p>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Guardar cuenta", "Save account")}
            </button>
            {a && <button type="button" className="btn-ghost" onClick={() => setEditando(false)}>{tr("Cancelar", "Cancel")}</button>}
          </div>
        </form>
      )}

      {data && data.payouts.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <h3 className="mb-2 text-sm font-semibold text-selva-900">{tr("Transferencias", "Transfers")}</h3>
          <table className="w-full text-left text-sm" data-testid="transferencias">
            <thead className="text-xs text-pizarra"><tr><th className="py-1 pr-3">{tr("Referencia", "Reference")}</th><th className="pr-3">{tr("Valor", "Amount")}</th><th className="pr-3">{tr("Estado", "Status")}</th><th>{tr("Fecha", "Date")}</th></tr></thead>
            <tbody>
              {data.payouts.map((p) => (
                <tr key={p.id} className="border-t border-selva-900/5">
                  <td className="py-2 pr-3 font-mono text-xs">{p.reference}{p.lodgingBooking && <span className="block text-pizarra">{tr("Reserva", "Booking")} {p.lodgingBooking.code}</span>}</td>
                  <td className="pr-3 font-semibold">{formatCOP(p.amountCop)}{p.feeCop > 0 && <span className="block text-xs font-normal text-pizarra">{tr("Costo Wompi:", "Wompi fee:")} {formatCOP(p.feeCop)}</span>}</td>
                  <td className="pr-3"><StatusBadge status={p.status} kind="payout" />{p.failureReason && <span className="block text-xs text-coral-600">{p.failureReason}</span>}</td>
                  <td>{formatDate(p.paidAt ?? p.dueAt, tr.idioma)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
