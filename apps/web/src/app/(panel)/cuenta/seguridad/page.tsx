import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { MfaSettings } from '@/components/account/MfaSettings';
import { FormAlert } from '@/components/forms/Field';

export default async function SeguridadPage({ searchParams }: { searchParams: Promise<{ requerido?: string }> }) {
  const user = await requireSession('/cuenta/seguridad');
  const { requerido } = await searchParams;
  const staff = user.role === 'ADMIN' || user.role === 'SUPPORT';
  return (
    <>
      <PanelTitle title="Seguridad de la cuenta">
        Protege tu cuenta con verificación en dos pasos: además de la contraseña, se pide un código de 6 dígitos de una app autenticadora.
      </PanelTitle>
      {requerido && user.mfaEnrollmentRequired && (
        <div className="mb-6">
          <FormAlert>Para usar el panel de administración primero debes activar la verificación en dos pasos.</FormAlert>
        </div>
      )}
      <MfaSettings enabled={user.mfaEnabled} staff={staff} />
    </>
  );
}
