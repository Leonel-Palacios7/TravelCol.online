import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { ContactForm } from '@/components/forms/ContactForm';
import { Foto } from '@/components/ui/Foto';
import { FOTOS } from '@/lib/fotos';

export const metadata: Metadata = { title: 'Contacto y PQR', description: 'Radica peticiones, quejas, reclamos o solicitudes sobre tus datos personales.' };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  return (
    <>
      <PageHeader eyebrow="Estamos para ayudarte" title="Contacto y PQR">
        Recibirás un número de radicado para hacer seguimiento a tu solicitud.
      </PageHeader>
      <section className="container-tc grid gap-10 py-10 lg:grid-cols-[1fr_1.3fr]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-naranja-100 via-naranja-50 to-anil-100 p-8 text-tinta">
          <p className="script text-3xl text-naranja-700">¡Hola!</p>
          <p className="mt-1 text-2xl font-bold text-selva-900">¿En qué podemos ayudarte hoy?</p>
          <p className="mt-4 text-pizarra">Peticiones, quejas, reclamos, sugerencias y solicitudes de titulares de datos personales (Ley 1581 de 2012).</p>
          <span className="relative mt-8 block aspect-[4/3] w-full overflow-hidden rounded-2xl"><Foto foto={FOTOS.colibri} alt="" sizes="(min-width: 1024px) 40vw, 100vw" /></span>
        </div>
        <ContactForm initialType={tipo} />
      </section>
    </>
  );
}
