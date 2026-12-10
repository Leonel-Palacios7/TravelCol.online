import type { Metadata } from 'next';
import { getT } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false } };

export default async function Page() {
  const t = await getT();
  return (
    <>
      <p className="eyebrow">{t('Te damos la bienvenida')}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t('Crear cuenta')}</h1>
      <p className="mt-2 mb-6 text-pizarra">{t('Es gratis. Cuéntanos qué quieres hacer y te llevamos directo allí al terminar.')}</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
