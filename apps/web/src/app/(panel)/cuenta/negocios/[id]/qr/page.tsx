import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { AlertTriangle } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { requireSession } from '@/lib/session';
import { SITE } from '@/lib/seo';
import type { MyBusiness } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { BotonImprimir } from '@/components/negocios/BotonImprimir';

export const metadata = { title: 'QR de tu negocio', robots: { index: false } };

/** QR en SVG (vectorial: se imprime nítido a cualquier tamaño). Verde selva sobre blanco, con buen contraste. */
async function qrSvg(url: string) {
  return QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'Q', margin: 1, color: { dark: '#17403c', light: '#ffffff' } });
}

export default async function QrNegocioPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ formato?: string }> }) {
  const tr = await getTr();
  await requireSession('/cuenta/negocios');
  const { id } = await params;
  const { formato } = await searchParams;
  const adhesivos = formato === 'adhesivos';
  const mine = await apiGet<MyBusiness[]>('/me/businesses');
  const b = mine.find((x) => x.id === id);
  if (!b) notFound();
  // `origen=qr` deja la visita identificable en la dirección; no cambia lo que se ve.
  const url = `${SITE}/negocios/${b.slug}?origen=qr`;
  const svg = await qrSvg(url);
  const publico = b.status === 'ACTIVE';
  const sinDominio = /localhost|127\.0\.0\.1/.test(SITE) || SITE.startsWith('http://');
  const base = `/cuenta/negocios/${b.id}/qr`;
  const tab = (activo: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-medium ${activo ? 'bg-naranja-500 text-tinta' : 'bg-white text-selva-900 shadow-tarjeta hover:bg-selva-50'}`;
  return (
    <>
      <div className="no-imprimir">
        <PanelTitle title={tr('QR de tu negocio', 'Your business QR code')} actions={<BotonImprimir />}>
          {tr('Imprímelo y pégalo en tu vitrina o en la caja: quien lo escanee ve tu ficha, horario y WhatsApp.', 'Print it and stick it on your window or till: anyone who scans it sees your page, hours and WhatsApp.')}{' '}
          <Link href={`/cuenta/negocios/${b.id}`} className="text-naranja-700 hover:underline">{tr('Volver a mi negocio', 'Back to my business')}</Link>
        </PanelTitle>
        {sinDominio && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-miel-100 p-4 text-sm text-tinta ring-1 ring-miel-300" data-testid="qr-sin-dominio">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{tr(`Este QR apunta a ${SITE}, una dirección que solo funciona en este computador. Imprime los adhesivos cuando TravelCol ya esté publicado con su dirección en internet.`, `This QR points to ${SITE}, an address that only works on this computer. Print the stickers once TravelCol is live at its public address.`)}</span>
          </p>
        )}
        {!publico && (
          <p role="status" className="mb-4 rounded-xl bg-crema p-4 text-sm text-pizarra ring-1 ring-selva-900/10" data-testid="qr-no-publicado">
            {tr('Tu ficha aún no está publicada: quien escanee el QR no la verá hasta que esté activa.', 'Your page is not published yet: people who scan the QR will not see it until it is active.')}
          </p>
        )}
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          <Link href={base} role="tab" aria-selected={!adhesivos} className={tab(!adhesivos)}>{tr('Cartel', 'Poster')}</Link>
          <Link href={`${base}?formato=adhesivos`} role="tab" aria-selected={adhesivos} className={tab(adhesivos)}>{tr('Hoja de adhesivos', 'Sticker sheet')}</Link>
        </div>
      </div>

      <div className="hoja-qr" data-testid="hoja-qr" data-formato={adhesivos ? 'adhesivos' : 'cartel'}>
        {adhesivos ? (
          <div className="grid grid-cols-3 gap-4 print:gap-2" data-testid="qr-adhesivos">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex flex-col items-center rounded-2xl bg-white p-3 text-center ring-1 ring-selva-900/15 [break-inside:avoid]">
                <div className="w-full max-w-[9rem] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="mt-1 text-[11px] leading-tight font-bold text-selva-900">{tr('Encuéntranos en', 'Find us on')} Travel<span className="text-naranja-600">Col</span></p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center ring-1 ring-selva-900/15 sm:p-10" data-testid="qr-cartel">
            <p className="text-lg font-bold text-selva-900">Travel<span className="text-naranja-600">Col</span><span className="text-sm font-medium text-pizarra">.online</span></p>
            <h2 className="mt-4 text-3xl font-bold text-selva-900 [overflow-wrap:anywhere]">{tr('Encuéntranos en TravelCol', 'Find us on TravelCol')}</h2>
            <p className="mt-2 text-xl font-semibold text-naranja-700 [overflow-wrap:anywhere]">{b.name}</p>
            <div className="mx-auto mt-6 w-full max-w-[18rem] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-5 text-base font-medium text-selva-900">{tr('Escanea con la cámara de tu celular', 'Scan with your phone camera')}</p>
            <p className="text-sm text-pizarra">{tr('Horario, ubicación, fotos y WhatsApp', 'Hours, location, photos and WhatsApp')}</p>
            <p className="mt-4 text-xs break-all text-pizarra">{SITE.replace(/^https?:\/\//, '')}/negocios/{b.slug}</p>
          </div>
        )}
      </div>
    </>
  );
}
