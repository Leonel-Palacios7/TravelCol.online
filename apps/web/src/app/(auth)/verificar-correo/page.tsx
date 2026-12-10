import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTr } from '@/lib/i18n/server';
import { VerifyEmail } from '@/components/forms/AuthForms';

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr('Verificar correo', 'Verify your email'), robots: { index: false } };
}

export default async function Page() {
  const tr = await getTr();
  return (
    <>
      <p className="eyebrow">{tr('Un paso más', 'One more step')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{tr('Verificar correo', 'Verify your email')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{tr('Estamos confirmando tu dirección de correo.', 'We are confirming your email address.')}</p>
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </>
  );
}
