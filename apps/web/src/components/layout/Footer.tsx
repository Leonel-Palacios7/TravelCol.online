import Link from 'next/link';
import { ArrowRight, BadgeCheck, CreditCard, Globe, Headset, Landmark, Lock, Mail, MapPin, Smartphone, Store, Wallet } from 'lucide-react';
import { FOTOS, type Foto as FotoDatos } from '@/lib/fotos';
import { Foto } from '../ui/Foto';
import { Logo } from './Logo';
import { empresa, lineaLegal } from '@/lib/empresa';
import { TornEdge } from '../ui/TornEdge';
import { getT } from '@/lib/i18n/server';
import { BotonInstalar } from '../pwa/InstalarApp';

const enlace = 'inline-flex items-center gap-1 text-white/75 transition-all duration-300 hover:translate-x-0.5 hover:text-naranja-200';

const COLUMNAS: Array<{ titulo: string; items: Array<[string, string]> }> = [
  {
    titulo: 'Explora',
    items: [
      ['/experiencias', 'Experiencias'],
      ['/descuentos', 'Descuentos'],
      ['/eventos', 'Eventos'],
      ['/fiestas', 'Calendario de fiestas'],
      ['/historia', 'Historia de los pueblos'],
      ['/destinos', 'Destinos'],
      ['/negocios', 'Comercio local'],
      ['/negocios/en-linea', 'Negocios en línea'],
      ['/como-funciona', 'Cómo funciona'],
      ['/preguntas-frecuentes', 'Preguntas frecuentes'],
    ],
  },
  {
    titulo: 'Crece con nosotros',
    items: [
      ['/proveedores', 'Sé anfitrión'],
      ['/para-negocios', 'Publica tu negocio'],
      ['/eventos/publicar', 'Publica tu evento'],
      ['/plataforma', 'La plataforma'],
      ['/cuenta', 'Mi cuenta'],
      ['/contacto', 'Contacto y PQR'],
    ],
  },
  {
    titulo: 'Legal',
    items: [
      ['/legal', 'Centro legal'],
      ['/legal/terminos', 'Términos y condiciones'],
      ['/legal/privacidad', 'Tratamiento de datos'],
      ['/legal/tus-datos', 'Tus datos personales'],
      ['/legal/cancelaciones', 'Cancelaciones y reembolsos'],
      ['/legal/medios-de-pago', 'Medios de pago'],
      ['/creditos', 'Créditos de fotografías'],
    ],
  },
];

const DESTINOS: Array<{ slug: string; nombre: string; foto: FotoDatos }> = [
  { slug: 'villeta', nombre: 'Villeta', foto: FOTOS.cascada },
  { slug: 'sasaima', nombre: 'Sasaima', foto: FOTOS.cafe },
  { slug: 'la-vega', nombre: 'La Vega', foto: FOTOS.fincaPiscina },
];

const PAGOS = [
  { icon: Landmark, texto: 'PSE' },
  { icon: Smartphone, texto: 'Nequi' },
  { icon: Wallet, texto: 'Daviplata' },
  { icon: CreditCard, texto: 'Tarjetas' },
  { icon: Globe, texto: 'PayPal' },
];

const GARANTIAS = [
  { icon: BadgeCheck, titulo: 'Anfitriones verificados', texto: 'Revisamos identidad y RNT' },
  { icon: Lock, titulo: 'Pago seguro', texto: 'Procesado por Wompi' },
  { icon: Headset, titulo: 'Te acompañamos', texto: 'Ayuda y PQR en línea' },
];

export async function Footer() {
  const legal = lineaLegal(empresa());
  const t = await getT();
  return (
    <footer className="relative mt-24 text-white/85">
      {/* Llamado a la acción sobre foto */}
      <div className="container-tc relative z-10 -mb-20">
        <div className="reveal relative isolate overflow-hidden rounded-[2rem] px-6 py-10 shadow-suave sm:px-12" data-reveal="zoom">
          <div className="absolute inset-0 -z-10">
            <Foto foto={FOTOS.atardecerMontanas} alt="" sizes="(min-width: 1280px) 1200px, 100vw" />
            <div className="absolute inset-0 bg-gradient-to-r from-naranja-700/90 via-naranja-600/75 to-anil-700/50" aria-hidden />
            <div className="fondo-cuadricula absolute inset-0 opacity-70" aria-hidden />
          </div>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="script text-3xl text-miel-200">{t('¿Listo para escaparte?')}</p>
              <p className="text-2xl font-bold text-white sm:text-3xl">{t('Tu próximo fin de semana empieza a una hora de Bogotá')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/experiencias" className="btn boton-brillo bg-white px-6 py-3 text-selva-900 shadow-sm hover:-translate-y-0.5 hover:bg-crema">
                {t('Ver experiencias')} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/para-negocios" className="btn border border-white/60 px-6 py-3 text-white hover:bg-white/15">
                <Store className="h-4 w-4" aria-hidden /> {t('Publica tu negocio')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden bg-selva-900 pt-28">
        <TornEdge position="top" color="#17403c" />
        {/* Sol y montañas decorativas */}
        <svg aria-hidden viewBox="0 0 1200 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-[0.07]">
          <circle cx="930" cy="80" r="46" fill="#f28c38" />
          <path d="M0 220 L180 90 L300 160 L470 40 L640 150 L760 100 L900 170 L1050 70 L1200 150 L1200 220Z" fill="#fff" />
        </svg>

        <div className="container-tc relative grid gap-12 pb-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="space-y-5">
            <Logo light />
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              {t('Experiencias auténticas con anfitriones locales y el comercio de cada pueblo en un solo lugar. Turismo que se queda en la región.')}
            </p>
            <p className="flex items-start gap-2 text-sm text-white/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-naranja-300" aria-hidden />
              {t('Villeta, Sasaima y La Vega · Cundinamarca, Colombia')}
            </p>
            <p className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 shrink-0 text-naranja-300" aria-hidden />
              <a href="mailto:leovanx5@gmail.com" className="text-white/80 underline-offset-4 transition-colors hover:text-naranja-200 hover:underline">leovanx5@gmail.com</a>
            </p>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-white/50 uppercase">{t('Medios de pago')}</p>
              <ul className="flex flex-wrap gap-2" aria-label={t('Medios de pago')}>
                {PAGOS.map((p) => (
                  <li key={p.texto}>
                    <Link
                      href="/legal/medios-de-pago"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium transition-colors hover:border-naranja-300 hover:text-naranja-200"
                    >
                      <p.icon className="h-3.5 w-3.5 text-naranja-300" aria-hidden />
                      {t(p.texto)}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-white/55">{t('Procesados por Wompi (Grupo Bancolombia); PSE es operado por ACH Colombia. PayPal, para planes de negocios.')}</p>
            </div>
            <BotonInstalar className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-naranja-300 hover:text-naranja-200" />
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {COLUMNAS.map((c) => (
              <nav key={c.titulo} aria-label={t(c.titulo)}>
                <h2 className="mb-4 text-sm font-semibold text-naranja-300">{t(c.titulo)}</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.items.map(([href, texto]) => (
                    <li key={href}><Link className={enlace} href={href}>{t(texto)}</Link></li>
                  ))}
                </ul>
              </nav>
            ))}
            <nav aria-label={t('Destinos')}>
              <h2 className="mb-4 text-sm font-semibold text-naranja-300">{t('Destinos')}</h2>
              <ul className="space-y-3">
                {DESTINOS.map((d) => (
                  <li key={d.slug}>
                    <Link href={`/destinos/${d.slug}`} className="group flex items-center gap-3 text-sm text-white/75 transition-colors hover:text-naranja-200">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/15">
                        <Foto foto={d.foto} alt="" sizes="44px" className="transition-transform duration-500 group-hover:scale-110" />
                      </span>
                      {d.nombre}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="container-tc relative">
          <ul className="grid gap-4 border-t border-white/10 py-8 sm:grid-cols-3">
            {GARANTIAS.map((g) => (
              <li key={g.titulo} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10">
                  <g.icon className="h-5 w-5 text-naranja-300" aria-hidden />
                </span>
                <span className="text-sm">
                  <span className="block font-semibold text-white">{t(g.titulo)}</span>
                  <span className="text-white/60">{t(g.texto)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative border-t border-white/10">
          <p className="container-tc py-4 text-xs leading-relaxed text-white/60">
            {t('TravelCol rechaza la explotación y el abuso sexual de niñas, niños y adolescentes en el turismo (Ley 679 de 2001 y Ley 1336 de 2009). Si conoces un caso, denúncialo en la Línea 141 del ICBF.')}
          </p>
        </div>
        <div className="relative border-t border-white/10">
          <div className="container-tc flex flex-col items-center justify-between gap-3 py-5 text-center text-xs text-white/55 sm:flex-row sm:text-left">
            <div>
              <p>© {new Date().getFullYear()} TravelCol.online · {t('Turismo local en Cundinamarca')}</p>
              {legal.length > 0 && <p className="mt-1 text-white/45">{legal.join(' · ')}</p>}
              <p className="mt-1">
                <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-naranja-200 hover:underline">{t('Superintendencia de Industria y Comercio')}</a>
              </p>
            </div>
            <p>{t('Pagos procesados por Wompi. TravelCol no almacena datos de tarjetas.')}</p>
            <p className="flex items-center gap-3">
              <span>
                Powered by{' '}
                <a href="https://remydev.com" target="_blank" rel="noopener" className="font-semibold text-white/80 underline-offset-2 hover:text-naranja-200 hover:underline">remydev.com</a>
              </span>
              <span className="franja-atardecer h-1.5 w-16 rounded-full" aria-hidden />
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
