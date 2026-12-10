import type { Metadata } from 'next';
import { getT } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { LoginForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false } };

export default async function Page() {
  const t = await getT();
  return (
    <>
      <p className="eyebrow">{t('¡Hola de nuevo!')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t('Ingresar')}</h1>
      <p className="mt-2 mb-6 text-pizarra">{t('Entra para ver tus negocios, reservas y favoritos.')}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
