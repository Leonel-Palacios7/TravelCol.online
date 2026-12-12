import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { apiGetOrNull } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import { SITE } from '@/lib/seo';
import { qrSvg } from '@/lib/qr';
import { PageHeader } from '@/components/ui/PageHeader';
import { BotonImprimir } from '@/components/negocios/BotonImprimir';
import { HojaQr } from '@/components/negocios/HojaQr';

interface Destination { slug: string; name: string }
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ formato?: string }> };

const load = (slug: string) => (/^[a-z0-9-]{2,80}$/.test(slug) ? apiGetOrNull<Destination>(`/destinations/${slug}`, { auth: false, revalidate: 300 }) : null);

export const metadata: Metadata = { title: 'QR de Pueblo Seguro para imprimir', robots: { index: false } };

/** Cartel o adhesivos de Pueblo Seguro (emergencias y mapa) para taxis, mototaxis, mostradores y la terminal. */
export default async function ImprimirPuebloSeguroPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { formato } = await searchParams;
  const d = await load(slug);
  if (!d) notFound();
  const tr = await getTr();
  const adhesivos = formato === 'adhesivos';
  const url = `${SITE}/destinos/${d.slug}/seguro?origen=qr`;
  const svg = await qrSvg(url);
  const sinDominio = /localhost|127\.0\.0\.1/.test(SITE) || SITE.startsWith('http://');
  const base = `/destinos/${d.slug}/seguro/imprimir`;
  const tab = (activo: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-medium ${activo ? 'bg-naranja-500 text-tinta' : 'bg-white text-selva-900 shadow-tarjeta hover:bg-selva-50'}`;
  return (
    <>
      <div className="no-imprimir">
        <PageHeader eyebrow={tr('Pueblo Seguro', 'Safe Town')} title={tr(`QR de emergencias de ${d.name}`, `${d.name} emergency QR code`)}>
          {tr('Imprímelo y pégalo en tu taxi, mototaxi, mostrador o en la terminal: el viajero escanea y ve los teléfonos de emergencia y el mapa de ayuda cercana.', 'Print it and stick it on your taxi, moto taxi, counter or at the bus terminal: travelers scan it and see the emergency numbers and the nearby help map.')}
        </PageHeader>
        <section className="container-tc py-8">
          {sinDominio && (
            <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-miel-100 p-4 text-sm text-tinta ring-1 ring-miel-300" data-testid="qr-sin-dominio">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{tr(`Este QR apunta a ${SITE}, una dirección que solo funciona en este computador. Imprime los adhesivos cuando TravelCol ya esté publicado con su dirección en internet.`, `This QR points to ${SITE}, an address that only works on this computer. Print the stickers once TravelCol is live at its public address.`)}</span>
            </p>
          )}
          <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist">
            <Link href={base} role="tab" aria-selected={!adhesivos} className={tab(!adhesivos)}>{tr('Cartel', 'Poster')}</Link>
            <Link href={`${base}?formato=adhesivos`} role="tab" aria-selected={adhesivos} className={tab(adhesivos)}>{tr('Hoja de adhesivos', 'Sticker sheet')}</Link>
            <span className="ml-auto"><BotonImprimir /></span>
          </div>
        </section>
      </div>
      <section className="container-tc pb-12">
        <HojaQr svg={svg} formato={adhesivos ? 'adhesivos' : 'cartel'} titulo={tr('Pueblo Seguro', 'Safe Town')} subtitulo={d.name}
          instruccion={tr('Escanea para ver los teléfonos de emergencia', 'Scan to see the emergency numbers')} detalle={tr('Policía, bomberos, hospital y mapa de ayuda cercana', 'Police, fire brigade, hospital and nearby help map')}
          enlace={`${SITE.replace(/^https?:\/\//, '')}/destinos/${d.slug}/seguro`}
          adhesivo={<>{tr('Emergencias en', 'Emergencies in')} {d.name}<br />Travel<span className="text-naranja-600">Col</span></>} />
      </section>
    </>
  );
}
