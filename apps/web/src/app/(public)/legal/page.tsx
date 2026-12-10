import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Ban, BookOpenCheck, Check, Landmark, Scale, ShieldCheck, Users, X } from 'lucide-react';
import { migasJsonLd } from '@/lib/seo';
import { PageHeader } from '@/components/ui/PageHeader';
import { DOCS_LEGALES, LegalLayout } from '@/components/legal/LegalNav';
import { JsonLd } from '@/components/seo/JsonLd';

import { getT } from '@/lib/i18n/server';
export const metadata: Metadata = {
  title: 'Centro legal: normas de turismo, consumo y datos en Colombia',
  description:
    'Qué dice la ley colombiana sobre tu viaje: Constitución, Ley 300 de 1996, Ley 2068 de 2020, Estatuto del Consumidor, habeas data y protección de la niñez. Beneficios, pros y contras para viajeros y anfitriones.',
  alternates: { canonical: '/legal' },
};

const CONSTITUCION = [
  { art: 'Art. 15', tema: 'Intimidad y habeas data', texto: 'Puedes conocer, actualizar y rectificar la información que se recoja sobre ti.' },
  { art: 'Art. 20', tema: 'Información veraz', texto: 'Tienes derecho a recibir información veraz e imparcial.' },
  { art: 'Art. 24', tema: 'Libre circulación', texto: 'Puedes circular libremente por el territorio nacional.' },
  { art: 'Art. 44', tema: 'Niñas, niños y adolescentes', texto: 'Sus derechos prevalecen y deben ser protegidos contra toda forma de explotación.' },
  { art: 'Art. 52', tema: 'Recreación', texto: 'Toda persona tiene derecho a la recreación y al aprovechamiento del tiempo libre.' },
  { art: 'Art. 78', tema: 'Consumidor', texto: 'La ley regula la calidad de bienes y servicios y la información que se da al público.' },
  { art: 'Art. 79 y 80', tema: 'Ambiente sano', texto: 'El Estado y las personas deben proteger la diversidad y la integridad del ambiente.' },
  { art: 'Art. 333', tema: 'Libertad de empresa', texto: 'La actividad económica es libre dentro de los límites del bien común.' },
];

const NORMAS = [
  { grupo: 'Turismo', icon: Landmark, items: [
    ['Ley 300 de 1996', 'Ley General de Turismo: define a los prestadores, crea el Registro Nacional de Turismo (RNT) y fija sus deberes con el turista.'],
    ['Ley 1558 de 2012', 'Ajusta la Ley 300 y fortalece la calidad y la sostenibilidad del turismo.'],
    ['Ley 2068 de 2020', 'Nueva ley de turismo: incluye a las plataformas digitales de servicios turísticos, que deben inscribirse en el RNT y verificar el RNT de quienes publican (art. 38).'],
    ['Decreto 1836 de 2021', 'Reglamenta las obligaciones de las plataformas digitales: exhibir el RNT del prestador y retirar anuncios irregulares.'],
    ['Decreto 1074 de 2015', 'Decreto Único del Sector Comercio, Industria y Turismo, que compila la reglamentación del RNT y del sector.'],
    ['Ley 1101 de 2006', 'Contribución parafiscal para la promoción del turismo, administrada por FONTUR.'],
  ] },
  { grupo: 'Consumidor y comercio electrónico', icon: Scale, items: [
    ['Ley 1480 de 2011', 'Estatuto del Consumidor: información veraz, precio total, garantías, retracto (art. 47) y reversión del pago (art. 51).'],
    ['Decreto 587 de 2016', 'Reglamenta la reversión del pago en compras electrónicas: 5 días hábiles para pedirla y 15 para hacerla efectiva.'],
    ['Ley 527 de 1999', 'Da validez jurídica a los mensajes de datos y a las aceptaciones electrónicas.'],
    ['Ley 2300 de 2023', 'Limita horarios y canales para contactar a los consumidores con fines comerciales.'],
  ] },
  { grupo: 'Datos personales', icon: ShieldCheck, items: [
    ['Ley 1581 de 2012', 'Régimen general de protección de datos personales: principios, derechos y deberes.'],
    ['Decreto 1377 de 2013', 'Reglamenta la autorización, las políticas de tratamiento y los plazos (compilado en el Decreto 1074 de 2015).'],
  ] },
  { grupo: 'Protección de la niñez', icon: Users, items: [
    ['Ley 679 de 2001', 'Previene la explotación sexual comercial de niñas, niños y adolescentes, incluido el turismo.'],
    ['Ley 1336 de 2009', 'Obliga a los prestadores turísticos a adoptar códigos de conducta contra la explotación sexual infantil.'],
  ] },
];

const BENEFICIOS_VIAJERO = [
  'Precio total en pesos antes de pagar, sin costos ocultos.',
  'Anfitriones con RNT verificado cuando la actividad lo exige.',
  'Retracto en 5 días hábiles si la experiencia no ha empezado.',
  'Reversión del pago si hay fraude o el servicio no se presta.',
  'Respuesta a tus PQR en máximo 15 días hábiles, con radicado.',
  'Control sobre tus datos: consultar, corregir y pedir que los borremos.',
];

const PROS_CONTRAS = {
  pros: [
    'Confianza: los viajeros prefieren prestadores formales y verificados.',
    'Acceso a programas de promoción y capacitación del sector (FONTUR, MinCIT, cámaras de comercio).',
    'Pagos electrónicos con soporte, que facilitan créditos y contabilidad.',
    'Protección ante reclamos: reglas claras de cancelación y evidencia de cada transacción.',
  ],
  contras: [
    'Trámites: inscripción y renovación anual del RNT ante la cámara de comercio.',
    'Costos: contribución parafiscal, impuestos y, en algunas actividades, pólizas y normas técnicas.',
    'Deberes de información y de datos personales que exigen orden administrativo.',
    'Sanciones de la SIC o del MinCIT si se incumplen las normas de consumo o de turismo.',
  ],
};

export default async function CentroLegalPage() {
  const t = await getT();
  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Centro legal', ruta: '/legal' }])} />
      <PageHeader eyebrow={t('Centro legal')} title={t('Tus derechos, en lenguaje claro')}>
        {t('Resumimos las normas colombianas que protegen tu viaje: desde la Constitución hasta las leyes de turismo, consumo y datos personales.')}
      </PageHeader>
      <LegalLayout actual="/legal">
        <div className="space-y-12">
          <section aria-labelledby="docs">
            <h2 id="docs" className="text-2xl font-bold text-selva-900">Nuestros documentos</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {DOCS_LEGALES.filter((d) => d.href !== '/legal').map((d) => (
                <li key={d.href}>
                  <Link href={d.href} className="group block h-full rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5 transition hover:-translate-y-0.5 hover:ring-naranja-500">
                    <span className="flex items-center justify-between font-semibold text-selva-900 group-hover:text-naranja-700">
                      {d.titulo}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                    <span className="mt-1 block text-sm text-pizarra">{t(d.resumen)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="constitucion">
            <h2 id="constitucion" className="flex items-center gap-2 text-2xl font-bold text-selva-900"><BookOpenCheck className="h-6 w-6 text-naranja-600" aria-hidden />{t('Desde la Constitución')}</h2>
            <p className="mt-2 text-pizarra">{t('La Constitución Política de 1991 reconoce derechos que se aplican directamente cuando viajas y reservas en línea.')}</p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {CONSTITUCION.map((c) => (
                <div key={c.art} className="rounded-xl bg-arena p-4">
                  <dt className="text-sm font-semibold text-selva-900"><span className="mr-2 rounded-full bg-white px-2 py-0.5 text-xs text-naranja-800">{t(c.art)}</span>{t(c.tema)}</dt>
                  <dd className="mt-1.5 text-sm text-pizarra">{t(c.texto)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="normas">
            <h2 id="normas" className="text-2xl font-bold text-selva-900">{t('Las leyes que aplicamos')}</h2>
            <div className="mt-5 space-y-6">
              {NORMAS.map((g) => (
                <div key={g.grupo}>
                  <h3 className="flex items-center gap-2 font-semibold text-selva-900"><g.icon className="h-5 w-5 text-naranja-600" aria-hidden />{t(g.grupo)}</h3>
                  <ul className="mt-3 divide-y divide-selva-900/5 rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5">
                    {g.items.map(([norma, texto]) => (
                      <li key={norma} className="grid gap-1 p-4 sm:grid-cols-[11rem_1fr]">
                        <span className="text-sm font-semibold text-selva-900">{t(norma!)}</span>
                        <span className="text-sm text-pizarra">{t(texto!)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="beneficios" className="rounded-xl2 bg-gradient-to-br from-selva-50 to-cielo-100 p-6">
            <h2 id="beneficios" className="flex items-center gap-2 text-2xl font-bold text-selva-900"><BadgeCheck className="h-6 w-6 text-selva-700" aria-hidden />{t('Beneficios para ti como viajero')}</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {BENEFICIOS_VIAJERO.map((b) => (
                <li key={b} className="flex gap-2 text-sm text-tinta"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-700" aria-hidden />{t(b)}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="pros">
            <h2 id="pros" className="text-2xl font-bold text-selva-900">{t('Formalizarse como anfitrión: pros y contras')}</h2>
            <p className="mt-2 text-pizarra">{t('Cumplir la ley tiene costos, pero también abre puertas. Así se ve el balance para un prestador turístico de la región.')}</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-600/20">
                <h3 className="font-semibold text-selva-800">Pros</h3>
                <ul className="mt-3 space-y-2">
                  {PROS_CONTRAS.pros.map((p) => <li key={p} className="flex gap-2 text-sm text-pizarra"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{t(p)}</li>)}
                </ul>
              </div>
              <div className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-coral-500/25">
                <h3 className="font-semibold text-coral-600">Contras</h3>
                <ul className="mt-3 space-y-2">
                  {PROS_CONTRAS.contras.map((p) => <li key={p} className="flex gap-2 text-sm text-pizarra"><X className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" aria-hidden />{t(p)}</li>)}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="ninez" className="rounded-xl2 bg-selva-900 p-6 text-white">
            <h2 id="ninez" className="flex items-center gap-2 text-xl font-bold"><Ban className="h-5 w-5 text-miel-300" aria-hidden />{t('Cero tolerancia con la explotación sexual infantil')}</h2>
            <p className="mt-2 text-sm text-white/80">{t('Es un delito. Si conoces un caso en un sitio turístico, denúncialo en la')} <strong className="text-white">{t('Línea 141 del ICBF')}</strong> {t('(gratis, 24 horas) o en la Línea 01 8000 91 8080.')}</p>
          </section>

          <section aria-labelledby="autoridades">
            <h2 id="autoridades" className="text-2xl font-bold text-selva-900">{t('Autoridades a las que puedes acudir')}</h2>
            <ul className="mt-4 space-y-2 text-sm text-pizarra">
              <li><strong className="text-selva-900">{t('Superintendencia de Industria y Comercio (SIC)')}</strong>{t(': protección al consumidor y datos personales.')}</li>
              <li><strong className="text-selva-900">{t('Ministerio de Comercio, Industria y Turismo')}</strong>{t(': quejas contra prestadores de servicios turísticos.')}</li>
              <li><strong className="text-selva-900">{t('Superintendencia Financiera de Colombia')}</strong>{t(': problemas con tu banco, Nequi, Daviplata o tarjeta.')}</li>
              <li><strong className="text-selva-900">ICBF</strong>{t(': protección de niñas, niños y adolescentes.')}</li>
            </ul>
            <p className="mt-4 rounded-xl border-l-4 border-miel-500 bg-miel-100 px-4 py-3 text-sm text-selva-900">
              {t('Este centro legal es informativo y resume normas vigentes a diciembre de 2026. No reemplaza la asesoría de un abogado; ante un caso concreto, consulta el texto oficial de cada norma.')}
            </p>
          </section>
        </div>
      </LegalLayout>
    </>
  );
}
