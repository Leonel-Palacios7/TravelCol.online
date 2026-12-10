import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTr } from '@/lib/i18n/server';
import { ForgotPasswordForm } from '@/components/forms/AuthForms';

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr('Recuperar contraseña', 'Reset your password'), robots: { index: false } };
}

export default async function Page() {
  const tr = await getTr();
  return (
    <>
      <p className="eyebrow">{tr('Tranquilo', 'No worries')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{tr('Recuperar contraseña', 'Reset your password')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{tr('Te enviaremos un enlace para restablecerla si el correo está registrado.', 'If the email is registered, we will send you a link to reset it.')}</p>
      <Suspense>
        <ForgotPasswordForm />
      </Suspense>
    </>
  );
}
