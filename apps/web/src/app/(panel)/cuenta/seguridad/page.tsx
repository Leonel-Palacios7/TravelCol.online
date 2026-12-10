import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { MfaSettings } from '@/components/account/MfaSettings';
import { FormAlert } from '@/components/forms/Field';

export default async function SeguridadPage({ searchParams }: { searchParams: Promise<{ requerido?: string }> }) {
  const tr = await getTr();
  const user = await requireSession('/cuenta/seguridad');
  const { requerido } = await searchParams;
  const staff = user.role === 'ADMIN' || user.role === 'SUPPORT';
  return (
    <>
      <PanelTitle title={tr("Seguridad de la cuenta", "Account security")}>
        {tr("Protege tu cuenta con verificación en dos pasos: además de la contraseña, se pide un código de 6 dígitos de una app autenticadora.", "Protect your account with two-step verification: besides your password, a 6-digit code from an authenticator app is required.")}
      </PanelTitle>
      {requerido && user.mfaEnrollmentRequired && (
        <div className="mb-6">
          <FormAlert>{tr("Para usar el panel de administración primero debes activar la verificación en dos pasos.", "To use the admin panel you must first turn on two-step verification.")}</FormAlert>
        </div>
      )}
      <MfaSettings enabled={user.mfaEnabled} staff={staff} />
    </>
  );
}
