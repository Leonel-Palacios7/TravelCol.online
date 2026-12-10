import type { Metadata } from 'next';
import { getT } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { VerifyEmail } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Verificar correo', robots: { index: false } };

export default async function Page() {
  const t = await getT();
  return (
    <>
      <p className="eyebrow">{t('Un paso más')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t('Verificar correo')}</h1>
      <p className="mt-2 mb-8 text-pizarra">{t('Estamos confirmando tu dirección de correo.')}</p>
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </>
  );
}
