'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, ShieldCheck } from 'lucide-react';
import {
  PAYOUT_ACCOUNT_TYPE_LABELS, PAYOUT_ACCOUNT_TYPES, PAYOUT_BANKS, PAYOUT_LEGAL_ID_LABELS, PAYOUT_LEGAL_ID_TYPES, payoutAccountSchema,
} from '@travelcol/contracts';
import { api, ClientApiError } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';
import type { PayoutAccountView } from '@/lib/types';

/** Formulario de la cuenta donde el proveedor o el negocio recibe su dinero. */
export function CuentaCobroForm({ endpoint, actual, titularSugerido }: { endpoint: string; actual: PayoutAccountView | null; titularSugerido?: string }) {
  const t = useT();
  const router = useRouter();
  const [editando, setEditando] = useState(!actual);
  const [banco, setBanco] = useState(actual?.bankCode ?? '1507');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const billetera = PAYOUT_BANKS.find((b) => b.code === banco && 'wallet' in b);

  async function enviar(form: HTMLFormElement) {
    setError(null);
    setOk(false);
    const fd = new FormData(form);
    const datos = {
      bankCode: fd.get('bankCode'), accountType: fd.get('accountType'), accountNumber: fd.get('accountNumber'),
      holderName: fd.get('holderName'), holderEmail: fd.get('holderEmail'), personType: fd.get('personType'),
      legalIdType: fd.get('legalIdType'), legalId: fd.get('legalId'), confirmOwnership: fd.get('confirmOwnership') === 'on',
    };
    const v = payoutAccountSchema.safeParse(datos);
    if (!v.success) {
      setErrores(Object.fromEntries(v.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrores({});
    setEnviando(true);
    try {
      await api(endpoint, { method: 'PUT', body: v.data });
      setOk(true);
      setEditando(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'No pudimos guardar la cuenta. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  if (!editando && actual) {
    return (
      <div className="card p-6">
        {ok && <div className="mb-4"><FormAlert kind="success">{t('Guardamos tu cuenta. La verificamos en máximo 2 días hábiles y te avisamos.')}</FormAlert></div>}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-pizarra">Te pagamos a</p>
            <p className="font-display text-xl font-bold text-selva-900">{actual.bankName} ···{actual.accountLast4}</p>
            <p className="text-sm">{PAYOUT_ACCOUNT_TYPE_LABELS[actual.accountType]} · {actual.holderName} · {actual.legalIdType} ···{actual.legalIdLast4}</p>
          </div>
          <EstadoCuenta estado={actual.status} />
        </div>
        {actual.status === 'REJECTED' && actual.reviewNotes && <p className="mt-3 rounded-xl bg-coral-600/10 p-3 text-sm text-coral-600">Motivo: {actual.reviewNotes}</p>}
        <button type="button" className="btn-ghost mt-4" onClick={() => setEditando(true)}>Cambiar cuenta</button>
        <p className="mt-2 text-xs text-pizarra">{t('Si cambias la cuenta, vuelve a verificación y los pagos pendientes esperan hasta aprobarla.')}</p>
      </div>
    );
  }

  return (
    <form className="card grid gap-4 p-6 sm:grid-cols-2" noValidate onSubmit={(e) => { e.preventDefault(); void enviar(e.currentTarget); }}>
      {error && <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>}
      <Field id="bankCode" label={t('Banco o billetera')} error={errores.bankCode}>
        <select id="bankCode" name="bankCode" className="input" value={banco} onChange={(e) => setBanco(e.target.value)}>
          {PAYOUT_BANKS.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
        </select>
      </Field>
      <Field id="accountType" label={t('Tipo de cuenta')} error={errores.accountType}>
        <select id="accountType" name="accountType" className="input" defaultValue={actual?.accountType ?? 'AHORROS'}>
          {PAYOUT_ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{PAYOUT_ACCOUNT_TYPE_LABELS[t]}</option>)}
        </select>
      </Field>
      <Field id="accountNumber" label={billetera ? `Celular registrado en ${billetera.name}` : 'Número de cuenta'} error={errores.accountNumber}
        hint={actual ? `Escribe el número completo de nuevo (hoy termina en ${actual.accountLast4}).` : 'Solo números. Se guarda cifrado.'}>
        <input id="accountNumber" name="accountNumber" className="input" inputMode="numeric" autoComplete="off" required />
      </Field>
      <Field id="holderName" label={t('Titular de la cuenta')} error={errores.holderName} hint={t('Tal como aparece en el banco.')}>
        <input id="holderName" name="holderName" className="input" defaultValue={actual?.holderName ?? titularSugerido} required />
      </Field>
      <Field id="personType" label={t('Tipo de titular')} error={errores.personType}>
        <select id="personType" name="personType" className="input" defaultValue={actual?.personType ?? 'NATURAL'}>
          <option value="NATURAL">Persona natural</option>
          <option value="JURIDICA">{t('Empresa (persona jurídica)')}</option>
        </select>
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-3">
        <Field id="legalIdType" label={t('Documento')} error={errores.legalIdType}>
          <select id="legalIdType" name="legalIdType" className="input" defaultValue={actual?.legalIdType ?? 'CC'}>
            {PAYOUT_LEGAL_ID_TYPES.map((t) => <option key={t} value={t}>{PAYOUT_LEGAL_ID_LABELS[t]}</option>)}
          </select>
        </Field>
        <Field id="legalId" label={t('Número')} error={errores.legalId}>
          <input id="legalId" name="legalId" className="input" inputMode="numeric" autoComplete="off" required />
        </Field>
      </div>
      <Field id="holderEmail" label={t('Correo para el comprobante')} error={errores.holderEmail}>
        <input id="holderEmail" name="holderEmail" type="email" className="input" defaultValue={actual?.holderEmail} required />
      </Field>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="confirmOwnership" className="mt-1 accent-naranja-500" />
        <span>{t('Confirmo que esta cuenta está a mi nombre o al de mi empresa, y autorizo a TravelCol a consignarme ahí el dinero de mis ventas.')}</span>
      </label>
      {errores.confirmOwnership && <p role="alert" className="field-error sm:col-span-2">{errores.confirmOwnership}</p>}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={enviando}>
          {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Guardar cuenta de cobro
        </button>
        {actual && <button type="button" className="btn-ghost" onClick={() => setEditando(false)}>{t('Cancelar')}</button>}
        <span className="inline-flex items-center gap-1 text-xs text-pizarra"><Lock className="h-3.5 w-3.5" aria-hidden />{t('El número y el documento se guardan cifrados; solo mostramos los últimos 4 dígitos.')}</span>
      </div>
    </form>
  );
}

export function EstadoCuenta({ estado }: { estado: PayoutAccountView['status'] }) {
  const m = {
    PENDING: { t: 'En verificación', c: 'bg-miel-100 text-tinta' },
    VERIFIED: { t: 'Verificada', c: 'bg-selva-50 text-selva-900' },
    REJECTED: { t: 'Rechazada', c: 'bg-coral-600/10 text-coral-600' },
  }[estado];
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${m.c}`}>{estado === 'VERIFIED' && <ShieldCheck className="h-3.5 w-3.5" aria-hidden />}{m.t}</span>;
}
