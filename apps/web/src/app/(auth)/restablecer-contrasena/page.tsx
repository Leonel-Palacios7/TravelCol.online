import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTr } from '@/lib/i18n/server';
import { ResetPasswordForm } from '@/components/forms/AuthForms';

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr('Nueva contraseña', 'New password'), robots: { index: false } };
}

export default async function Page() {
  const tr = await getTr();
  return (
    <>
      <p className="eyebrow">{tr('Casi listo', 'Almost done')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{tr('Nueva contraseña', 'New password')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{tr('Elige una contraseña de al menos 10 caracteres con letras y números.', 'Choose a password with at least 10 characters, including letters and numbers.')}</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
