import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AvisoSoloEspanol } from '@/components/legal/AvisoSoloEspanol';
import { apiGetOrNull } from '@/lib/api-server';
import { formatDate } from '@/lib/format';
import { migasJsonLd } from '@/lib/seo';
import { PageHeader } from '@/components/ui/PageHeader';
import { anclaLegal, SimpleMarkdown, titulosLegales } from '@/components/ui/SimpleMarkdown';
import { LegalLayout } from '@/components/legal/LegalNav';
import { JsonLd } from '@/components/seo/JsonLd';

const DOCS = { terminos: 'TERMS', privacidad: 'PRIVACY', cancelaciones: 'CANCELLATION', proveedores: 'PROVIDER_TERMS' } as const;
const DESCRIPCIONES: Record<keyof typeof DOCS, string> = {
  terminos: 'Términos y condiciones de TravelCol.online: reservas, pagos con Wompi, anfitriones con RNT, derechos del consumidor (Ley 1480 de 2011) y PQR.',
  privacidad: 'Política de tratamiento de datos personales de TravelCol.online según la Ley 1581 de 2012: finalidades, derechos, plazos y seguridad.',
  cancelaciones: 'Políticas de cancelación flexible, moderada y estricta, derecho de retracto (5 días hábiles) y reversión del pago (Decreto 587 de 2016).',
  proveedores: 'Condiciones para anfitriones y proveedores turísticos: RNT vigente, obligaciones de la Ley 300 de 1996, comisión, liquidaciones y código de conducta.',
};
interface LegalDoc { title: string; version: string; content: string; publishedAt: string }
type Params = { params: Promise<{ doc: string }> };

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

const load = (doc: string) => {
  const type = DOCS[doc as keyof typeof DOCS];
  return type ? apiGetOrNull<LegalDoc>(`/legal/current?type=${type}`, { auth: false, revalidate: 600 }) : null;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const doc = (await params).doc;
  const d = await load(doc);
  return {
    title: d?.title ?? 'Documento legal',
    description: DESCRIPCIONES[doc as keyof typeof DOCS],
    alternates: { canonical: `/legal/${doc}` },
  };
}

export default async function LegalPage({ params }: Params) {
  const doc = (await params).doc;
  const d = await load(doc);
  if (!d) notFound();
  const indice = titulosLegales(d.content).map((t) => ({ id: anclaLegal(t), titulo: t }));
  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Legal', ruta: '/legal' }, { nombre: d.title, ruta: `/legal/${doc}` }])} />
      <PageHeader eyebrow="Legal" title={d.title}>Versión {d.version} · vigente desde {formatDate(d.publishedAt)}</PageHeader>
      <AvisoSoloEspanol />
      <LegalLayout actual={`/legal/${doc}`} indice={indice}>
        <article><SimpleMarkdown source={d.content} /></article>
      </LegalLayout>
    </>
  );
}
