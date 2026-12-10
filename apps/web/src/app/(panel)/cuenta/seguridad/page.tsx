import { requireSession } from '@/lib/session';
import { PanelTitle } from '@/components/panel/PanelShell';
import { MfaSettings } from '@/components/account/MfaSettings';
import { FormAlert } from '@/components/forms/Field';

import { getT } from '@/lib/i18n/server';
export default async function SeguridadPage({ searchParams }: { searchParams: Promise<{ requerido?: string }> }) {
  const t = await getT();
  const user = await requireSession('/cuenta/seguridad');
  const { requerido } = await searchParams;
  const staff = user.role === 'ADMIN' || user.role === 'SUPPORT';
  return (
    <>
      <PanelTitle title={t('Seguridad de la cuenta')}>
        {t('Protege tu cuenta con verificación en dos pasos: además de la contraseña, se pide un código de 6 dígitos de una app autenticadora.')}
      </PanelTitle>
      {requerido && user.mfaEnrollmentRequired && (
        <div className="mb-6">
          <FormAlert>{t('Para usar el panel de administración primero debes activar la verificación en dos pasos.')}</FormAlert>
        </div>
      )}
      <MfaSettings enabled={user.mfaEnabled} staff={staff} />
    </>
  );
}
