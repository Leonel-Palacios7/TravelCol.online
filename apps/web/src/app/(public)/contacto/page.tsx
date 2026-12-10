import type { Metadata } from 'next';
import { Mail } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { ContactForm } from '@/components/forms/ContactForm';
import { Foto } from '@/components/ui/Foto';
import { FOTOS } from '@/lib/fotos';
import { ConsultarRadicado } from '@/components/forms/ConsultarRadicado';
import { empresa } from '@/lib/empresa';
import { getSession } from '@/lib/session';
import { getT } from '@/lib/i18n/server';

export const metadata: Metadata = { title: 'Contacto y PQR', description: 'Radica peticiones, quejas, reclamos o solicitudes sobre tus datos personales.' };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const [{ tipo }, user, t] = await Promise.all([searchParams, getSession(), getT()]);
  const correo = empresa().correo ?? 'leovanx5@gmail.com';
  return (
    <>
      <PageHeader eyebrow={t('Estamos para ayudarte')} title={t('Contacto y PQR')}>
        {t('Recibirás un número de radicado para hacer seguimiento a tu solicitud.')}
      </PageHeader>
      <section className="container-tc grid gap-10 py-10 lg:grid-cols-[1fr_1.3fr]">
        <div className="relative self-start overflow-hidden rounded-3xl bg-gradient-to-br from-naranja-100 via-naranja-50 to-anil-100 p-8 text-tinta">
          <p className="script text-3xl text-naranja-700">{t('¡Hola!')}</p>
          <p className="mt-1 text-2xl font-bold text-selva-900">{t('¿En qué podemos ayudarte hoy?')}</p>
          <p className="mt-4 text-pizarra">{t('Peticiones, quejas, reclamos, sugerencias y solicitudes de titulares de datos personales (Ley 1581 de 2012).')}</p>
          <a href={`mailto:${correo}`} className="group mt-5 flex items-center gap-3 rounded-2xl bg-white/80 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-suave">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-naranja-500 text-tinta"><Mail className="h-5 w-5" aria-hidden /></span>
            <span>
              <span className="block text-xs text-pizarra">{t('Escríbenos al correo')}</span>
              <span className="font-semibold break-all text-selva-900 group-hover:text-naranja-700">{correo}</span>
            </span>
          </a>
          <span className="relative mt-8 block aspect-[4/3] w-full overflow-hidden rounded-2xl"><Foto foto={FOTOS.colibri} alt="" sizes="(min-width: 1024px) 40vw, 100vw" /></span>
        </div>
        <div className="grid content-start gap-8">
          <ContactForm initialType={tipo} nombre={user?.fullName} correo={user?.email} />
          <ConsultarRadicado />
        </div>
      </section>
    </>
  );
}
