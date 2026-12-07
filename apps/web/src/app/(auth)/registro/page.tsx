import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false } };

export default function Page() {
  return (
    <>
      <p className="eyebrow">Te damos la bienvenida</p>
      <h1 className="mt-1 text-3xl font-bold text-selva-900">Crea tu cuenta gratis</h1>
      <p className="mt-2 mb-6 text-pizarra">Guarda negocios, reserva experiencias o publica tu negocio. Si ofreces tours, luego podrás solicitar ser anfitrión.</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
