import type { Metadata } from 'next';
import { getT } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } };

export default async function Page() {
  const t = await getT();
  return (
    <>
      <p className="eyebrow">{t('Casi listo')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t('Nueva contraseña')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{t('Elige una contraseña de al menos 10 caracteres con letras y números.')}</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
