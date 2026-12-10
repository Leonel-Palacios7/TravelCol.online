'use client';

import { useRouter } from 'next/navigation';
import { useTr } from '@/lib/i18n/cliente';
import { useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import type { MfaEnabledDto, MfaSetupDto } from '@travelcol/contracts';
import { api } from '@/lib/api-client';
import { Field, FormAlert } from '@/components/forms/Field';

/**
 * Activación de la verificación en dos pasos (TOTP):
 * 1. Genera el QR. 2. Confirma con un código. 3. Muestra los códigos de recuperación UNA vez.
 */
export function MfaSettings({ enabled, staff }: { enabled: boolean; staff: boolean }) {
  const tr = useTr();
  const router = useRouter();
  const [setup, setSetup] = useState<MfaSetupDto | null>(null);
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  if (recovery) {
    return (
      <div className="card space-y-4 p-6">
        <FormAlert kind="success">{tr("Verificación en dos pasos activada. Cerramos tus otras sesiones abiertas.", "Two-step verification turned on. We signed out your other open sessions.")}</FormAlert>
        <div>
          <h2 className="font-semibold text-selva-900">{tr("Guarda tus códigos de recuperación", "Save your recovery codes")}</h2>
          <p className="mt-1 text-sm text-pizarra">
            {tr("Cada código sirve una sola vez si pierdes el teléfono. No los volverás a ver: guárdalos en un gestor de contraseñas o imprímelos.", "Each code works once if you lose your phone. You won’t see them again: keep them in a password manager or print them.")}
          </p>
        </div>
        <ul data-testid="codigos-recuperacion" className="grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-5">
          {recovery.map((c) => (
            <li key={c} className="rounded-lg bg-selva-100 px-3 py-2 text-center">{c}</li>
          ))}
        </ul>
        <button type="button" className="btn-primary" onClick={() => { setRecovery(null); router.refresh(); }}>
          {tr("Ya los guardé", "I saved them")}
        </button>
      </div>
    );
  }

  if (enabled) {
    return (
      <div className="card space-y-4 p-6">
        <p className="flex items-center gap-2 font-semibold text-selva-800">
          <ShieldCheck className="h-5 w-5" aria-hidden /> {tr("La verificación en dos pasos está activa.", "Two-step verification is on.")}
        </p>
        {staff ? (
          <p className="text-sm text-pizarra">{tr("Las cuentas de administración y soporte deben mantenerla activa.", "Admin and support accounts must keep it on.")}</p>
        ) : (
          <form
            className="space-y-3 border-t border-selva-900/10 pt-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(() => api('/auth/mfa/disable', { body: { password, code } }));
              if (ok) router.refresh();
            }}
          >
            <p className="text-sm text-pizarra">{tr("Para desactivarla confirma tu contraseña y un código actual.", "To turn it off, confirm your password and a current code.")}</p>
            <Field id="mfa-password" label={tr("Contraseña", "Password")}>
              <input id="mfa-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field id="mfa-code-off" label={tr("Código de verificación", "Verification code")}>
              <input id="mfa-code-off" inputMode="numeric" autoComplete="one-time-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            {error && <FormAlert>{error}</FormAlert>}
            <button className="btn-ghost" disabled={busy}>{tr("Desactivar verificación en dos pasos", "Turn off two-step verification")}</button>
          </form>
        )}
      </div>
    );
  }

  if (!setup) {
    return (
      <div className="card space-y-4 p-6">
        <p className="text-sm text-pizarra">
          {tr("Necesitas una app autenticadora en tu teléfono, por ejemplo Google Authenticator, Microsoft Authenticator o 1Password.", "You need an authenticator app on your phone, for example Google Authenticator, Microsoft Authenticator or 1Password.")}
        </p>
        {error && <FormAlert>{error}</FormAlert>}
        <button type="button" className="btn-primary" disabled={busy} onClick={async () => setSetup(await run(() => api<MfaSetupDto>('/auth/mfa/setup', { body: {} })))}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Activar verificación en dos pasos", "Turn on two-step verification")}
        </button>
      </div>
    );
  }

  return (
    <form
      className="card space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(() => api<MfaEnabledDto>('/auth/mfa/enable', { body: { code } }));
        if (r) setRecovery(r.recoveryCodes);
      }}
    >
      <ol className="list-decimal space-y-2 pl-5 text-sm text-pizarra">
        <li>{tr("Escanea este código QR con tu app autenticadora.", "Scan this QR code with your authenticator app.")}</li>
        <li>{tr("Escribe el código de 6 dígitos que muestra la app.", "Enter the 6-digit code shown in the app.")}</li>
      </ol>
      <img src={setup.qrDataUrl} alt={tr("Código QR para la app autenticadora", "QR code for the authenticator app")} width={200} height={200} className="rounded-lg border border-selva-900/10" />
      <p className="text-xs text-pizarra">
        {tr("¿No puedes escanear? Escribe esta clave:", "Can’t scan? Enter this key:")} <code data-testid="mfa-secreto" className="break-all font-mono text-tinta">{setup.secret}</code>
      </p>
      <Field id="mfa-code" label={tr("Código de 6 dígitos", "6-digit code")}>
        <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button className="btn-primary" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{tr("Confirmar y activar", "Confirm and turn on")}
      </button>
    </form>
  );
}
