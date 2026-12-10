'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useRouter } from 'next/navigation';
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
  const t = useT();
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
        <FormAlert kind="success">{t('Verificación en dos pasos activada. Cerramos tus otras sesiones abiertas.')}</FormAlert>
        <div>
          <h2 className="font-semibold text-selva-900">{t('Guarda tus códigos de recuperación')}</h2>
          <p className="mt-1 text-sm text-pizarra">
            {t('Cada código sirve una sola vez si pierdes el teléfono. No los volverás a ver: guárdalos en un gestor de contraseñas o imprímelos.')}
          </p>
        </div>
        <ul data-testid="codigos-recuperacion" className="grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-5">
          {recovery.map((c) => (
            <li key={c} className="rounded-lg bg-selva-100 px-3 py-2 text-center">{c}</li>
          ))}
        </ul>
        <button type="button" className="btn-primary" onClick={() => { setRecovery(null); router.refresh(); }}>
          {t('Ya los guardé')}
        </button>
      </div>
    );
  }

  if (enabled) {
    return (
      <div className="card space-y-4 p-6">
        <p className="flex items-center gap-2 font-semibold text-selva-800">
          <ShieldCheck className="h-5 w-5" aria-hidden /> La verificación en dos pasos está activa.
        </p>
        {staff ? (
          <p className="text-sm text-pizarra">{t('Las cuentas de administración y soporte deben mantenerla activa.')}</p>
        ) : (
          <form
            className="space-y-3 border-t border-selva-900/10 pt-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(() => api('/auth/mfa/disable', { body: { password, code } }));
              if (ok) router.refresh();
            }}
          >
            <p className="text-sm text-pizarra">{t('Para desactivarla confirma tu contraseña y un código actual.')}</p>
            <Field id="mfa-password" label={t('Contraseña')}>
              <input id="mfa-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field id="mfa-code-off" label={t('Código de verificación')}>
              <input id="mfa-code-off" inputMode="numeric" autoComplete="one-time-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            {error && <FormAlert>{error}</FormAlert>}
            <button className="btn-ghost" disabled={busy}>{t('Desactivar verificación en dos pasos')}</button>
          </form>
        )}
      </div>
    );
  }

  if (!setup) {
    return (
      <div className="card space-y-4 p-6">
        <p className="text-sm text-pizarra">
          {t('Necesitas una app autenticadora en tu teléfono, por ejemplo Google Authenticator, Microsoft Authenticator o 1Password.')}
        </p>
        {error && <FormAlert>{error}</FormAlert>}
        <button type="button" className="btn-primary" disabled={busy} onClick={async () => setSetup(await run(() => api<MfaSetupDto>('/auth/mfa/setup', { body: {} })))}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Activar verificación en dos pasos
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
        <li>{t('Escanea este código QR con tu app autenticadora.')}</li>
        <li>{t('Escribe el código de 6 dígitos que muestra la app.')}</li>
      </ol>
      <img src={setup.qrDataUrl} alt={t('Código QR para la app autenticadora')} width={200} height={200} className="rounded-lg border border-selva-900/10" />
      <p className="text-xs text-pizarra">
        {t('¿No puedes escanear? Escribe esta clave:')} <code data-testid="mfa-secreto" className="break-all font-mono text-tinta">{setup.secret}</code>
      </p>
      <Field id="mfa-code" label={t('Código de 6 dígitos')}>
        <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      {error && <FormAlert>{error}</FormAlert>}
      <button className="btn-primary" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Confirmar y activar
      </button>
    </form>
  );
}
