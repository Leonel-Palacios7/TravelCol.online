import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getT } from '@/lib/i18n/server';
import { LoginForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false } };

export default async function Page() {
  const t = (await getT()).auth;
  return (
    <>
      <p className="eyebrow">{t.holaDeNuevo}</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">{t.ingresarTitulo}</h1>
      <p className="mt-2 mb-6 text-pizarra">{t.ingresarTexto}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
