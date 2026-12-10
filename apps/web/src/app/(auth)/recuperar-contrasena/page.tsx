import type { Metadata } from 'next';
import { getT } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { ForgotPasswordForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false } };

export default async function Page() {
  const t = await getT();
  return (
    <>
      <p className="eyebrow">{t('Tranquilo')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t('Recuperar contraseña')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{t('Te enviaremos un enlace para restablecerla si el correo está registrado.')}</p>
      <Suspense>
        <ForgotPasswordForm />
      </Suspense>
    </>
  );
}
