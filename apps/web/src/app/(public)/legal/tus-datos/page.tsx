import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Download, Eye, FileSearch, PencilLine, ShieldCheck, Trash2, UserX } from 'lucide-react';
import { migasJsonLd } from '@/lib/seo';
import { PageHeader } from '@/components/ui/PageHeader';
import { LegalLayout } from '@/components/legal/LegalNav';
import { JsonLd } from '@/components/seo/JsonLd';

import { getT } from '@/lib/i18n/server';
export const metadata: Metadata = {
  title: 'Tus datos personales: derechos de habeas data',
  description:
    'Conoce, actualiza, rectifica o pide borrar tus datos en TravelCol.online. Derechos del artículo 15 de la Constitución y de la Ley 1581 de 2012, con plazos de respuesta de 10 y 15 días hábiles.',
  alternates: { canonical: '/legal/tus-datos' },
};

const DERECHOS = [
  { icon: Eye, titulo: 'Conocer', texto: 'Saber qué datos tuyos tenemos y para qué los usamos.' },
  { icon: PencilLine, titulo: 'Actualizar y rectificar', texto: 'Corregir datos incompletos, inexactos o desactualizados.' },
  { icon: FileSearch, titulo: 'Pedir prueba', texto: 'Solicitar la prueba de la autorización que nos diste.' },
  { icon: UserX, titulo: 'Revocar', texto: 'Retirar tu autorización, por ejemplo para recibir ofertas.' },
  { icon: Trash2, titulo: 'Suprimir', texto: 'Pedir que borremos tus datos si no hay un deber legal de conservarlos.' },
  { icon: ShieldCheck, titulo: 'Quejarte ante la SIC', texto: 'Acudir a la Superintendencia de Industria y Comercio después de tramitar tu solicitud con nosotros.' },
];

export default async function TusDatosPage() {
  const t = await getT();
  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Legal', ruta: '/legal' }, { nombre: 'Tus datos personales', ruta: '/legal/tus-datos' }])} />
      <PageHeader eyebrow={t('Habeas data')} title={t('Tus datos personales, bajo tu control')}>
        {t('El artículo 15 de la Constitución y la Ley 1581 de 2012 te dan derechos sobre tu información. Así los ejerces en TravelCol.')}
      </PageHeader>
      <LegalLayout actual="/legal/tus-datos">
        <div className="space-y-12">
          <section aria-labelledby="derechos">
            <h2 id="derechos" className="text-2xl font-bold text-selva-900">{t('Tus derechos')}</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DERECHOS.map((d) => (
                <li key={d.titulo} className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-naranja-100 text-naranja-700"><d.icon className="h-5 w-5" aria-hidden /></span>
                  <h3 className="mt-3 font-semibold text-selva-900">{t(d.titulo)}</h3>
                  <p className="mt-1 text-sm text-pizarra">{t(d.texto)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="plazos">
            <h2 id="plazos" className="flex items-center gap-2 text-2xl font-bold text-selva-900"><Clock className="h-6 w-6 text-naranja-600" aria-hidden />{t('Plazos de respuesta')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl2 bg-arena p-5">
                <p className="text-sm font-semibold text-selva-900">Consultas</p>
                <p className="mt-1 text-3xl font-bold text-naranja-700">{t('10 días hábiles')}</p>
                <p className="mt-1 text-sm text-pizarra">{t('Prorrogables hasta 5 días hábiles más, con aviso del motivo (Ley 1581, art. 14).')}</p>
              </div>
              <div className="rounded-xl2 bg-arena p-5">
                <p className="text-sm font-semibold text-selva-900">Reclamos</p>
                <p className="mt-1 text-3xl font-bold text-naranja-700">{t('15 días hábiles')}</p>
                <p className="mt-1 text-sm text-pizarra">{t('Corrección, supresión o incumplimiento. Prorrogables hasta 8 días hábiles más (Ley 1581, art. 15).')}</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="como">
            <h2 id="como" className="text-2xl font-bold text-selva-900">{t('Cómo hacerlo')}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5">
                <h3 className="flex items-center gap-2 font-semibold text-selva-900"><Download className="h-5 w-5 text-selva-700" aria-hidden />{t('Desde tu cuenta, al instante')}</h3>
                <p className="mt-2 text-sm text-pizarra">{t('En')} <strong>{t('Mi cuenta › Perfil')}</strong> {t('puedes corregir tus datos, cambiar tus preferencias de correos, descargar una copia de tu información y pedir la eliminación de tu cuenta.')}</p>
                <Link href="/cuenta/perfil" className="btn-ghost mt-4">Ir a mi perfil</Link>
              </div>
              <div className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5">
                <h3 className="flex items-center gap-2 font-semibold text-selva-900"><FileSearch className="h-5 w-5 text-selva-700" aria-hidden />{t('Con una solicitud formal')}</h3>
                <p className="mt-2 text-sm text-pizarra">{t('Radica tu consulta o reclamo en el formulario de contacto con el tipo')} <strong>Datos personales</strong>{t('. Te damos un número de radicado y te respondemos por correo dentro de los plazos legales.')}</p>
                <Link href="/contacto?tipo=DATOS_PERSONALES" className="btn-primary mt-4">Radicar solicitud</Link>
              </div>
            </div>
            <p className="mt-4 text-sm text-pizarra">{t('Para proteger tu información, podemos pedirte que confirmes tu identidad antes de responder. Lee también la')} <Link href="/legal/privacidad" className="font-semibold text-naranja-700 hover:underline">{t('política de tratamiento de datos')}</Link>.</p>
          </section>
        </div>
      </LegalLayout>
    </>
  );
}
