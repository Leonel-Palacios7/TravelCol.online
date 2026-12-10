import type { Metadata } from 'next';
import { getTr } from '@/lib/i18n/server';
import { PageHeader } from '@/components/ui/PageHeader';
import { Foto } from '@/components/ui/Foto';
import { FOTOS } from '@/lib/fotos';

export const metadata: Metadata = {
  title: 'Créditos de fotografías',
  description: 'Fotógrafos cuyas imágenes usamos en TravelCol.online bajo la licencia de Unsplash.',
  alternates: { canonical: '/creditos' },
};

export default async function CreditosPage() {
  const fotos = Object.values(FOTOS);
  const tr = await getTr();
  return (
    <>
      <PageHeader eyebrow={tr("Gracias", "Thank you")} title={tr("Créditos de fotografías", "Photo credits")}>
        {tr("Usamos fotografías de Unsplash bajo su licencia gratuita. Las experiencias muestran además las fotos que suben sus anfitriones.", "We use Unsplash photos under its free license. Experiences also show the photos their hosts upload.")}
      </PageHeader>
      <section className="container-tc py-12">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {fotos.map((f, i) => (
            <li key={f.id} className="reveal overflow-hidden rounded-2xl bg-white shadow-tarjeta" style={{ '--reveal-delay': `${(i % 4) * 80}ms` } as React.CSSProperties}>
              <div className="relative aspect-[4/3]">
                <Foto foto={f} ansiosa={i < 8} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              </div>
              <p className="p-4 text-sm text-pizarra">
                <span className="block font-medium text-selva-900">{tr(f.alt, f.altEn ?? f.alt)}</span>
                {tr(`Foto de ${f.autor} en`, `Photo by ${f.autor} on`)}{' '}
                <a href="https://unsplash.com/?utm_source=travelcol&utm_medium=referral" className="text-naranja-700 underline" rel="noopener noreferrer" target="_blank">
                  Unsplash
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
