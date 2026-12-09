import Link from 'next/link';
import { ArrowRight, BadgeCheck, Headset, Lock, Mail, MapPin, Store } from 'lucide-react';
import { FOTOS, type Foto as FotoDatos } from '@/lib/fotos';
import { Foto } from '../ui/Foto';
import { Logo } from './Logo';
import { TornEdge } from '../ui/TornEdge';
import { LogosPago } from '@/components/pagos/LogosPago';
import { moduloActivo } from '@/lib/modulos';
import { correoContacto, empresa } from '@/lib/empresa';

const enlace = 'inline-flex items-center gap-1 text-white/75 transition-all duration-300 hover:translate-x-0.5 hover:text-naranja-200';

const COLUMNAS: Array<{ titulo: string; items: Array<[string, string]> }> = [
  {
    titulo: 'Explora',
    items: [
      ['/experiencias', 'Experiencias'],
      ['/ofertas', 'Ofertas y descuentos'],
      ['/destinos', 'Destinos'],
      ['/negocios', 'Comercio local'],
      ['/negocios-en-linea', 'Negocios en línea'],
      ['/como-funciona', 'Cómo funciona'],
      ['/preguntas-frecuentes', 'Preguntas frecuentes'],
    ],
  },
  {
    titulo: 'Crece con nosotros',
    items: [
      ['/proveedores', 'Sé anfitrión'],
      ['/para-negocios', 'Publica tu negocio'],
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
      ['/legal/medios-de-pago', 'Medios de pago y tus derechos'],
      ['/legal/proveedores', 'Condiciones para anfitriones'],
      ['/creditos', 'Créditos de fotografías'],
    ],
  },
];

const DESTINOS: Array<{ slug: string; nombre: string; foto: FotoDatos }> = [
  { slug: 'villeta', nombre: 'Villeta', foto: FOTOS.cascada },
  { slug: 'sasaima', nombre: 'Sasaima', foto: FOTOS.cafe },
  { slug: 'la-vega', nombre: 'La Vega', foto: FOTOS.fincaPiscina },
];

const GARANTIAS = [
  { icon: BadgeCheck, titulo: 'Anfitriones verificados', texto: 'Revisamos identidad y RNT' },
  { icon: Lock, titulo: 'Pago seguro', texto: 'Procesado por Wompi' },
  { icon: Headset, titulo: 'Te acompañamos', texto: 'Ayuda y PQR en línea' },
];

/** Enlaces que pertenecen al módulo de experiencias (se ocultan si está apagado). */
const DE_EXPERIENCIAS = new Set(['/experiencias', '/proveedores', '/legal/proveedores']);

export function Footer() {
  const experiencias = moduloActivo('experiencias');
  const columnas = COLUMNAS.map((c) => ({ ...c, items: c.items.filter(([href]) => experiencias || !DE_EXPERIENCIAS.has(href)) }));
  const datos = empresa();
  const correo = correoContacto();
  return (
    <footer className="relative mt-24 text-white/85">
      {/* Llamado a la acción sobre foto */}
      <div className="container-tc relative z-10 -mb-20">
        <div className="reveal relative isolate overflow-hidden rounded-[2rem] px-6 py-10 shadow-suave sm:px-12" data-reveal="zoom">
          <div className="absolute inset-0 -z-10">
            <Foto foto={FOTOS.atardecerMontanas} alt="" sizes="(min-width: 1280px) 1200px, 100vw" />
            <div className="absolute inset-0 bg-gradient-to-r from-naranja-700/90 via-naranja-600/75 to-anil-700/50" aria-hidden />
          </div>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="script text-3xl text-miel-200">¿Listo para escaparte?</p>
              <p className="text-2xl font-bold text-white sm:text-3xl">Tu próximo fin de semana empieza a solo una hora de Bogotá</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={experiencias ? '/experiencias' : '/destinos'} className="btn bg-white px-6 py-3 text-selva-900 shadow-sm hover:-translate-y-0.5 hover:bg-crema">
                {experiencias ? 'Ver experiencias' : 'Ver municipios'} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/para-negocios" className="btn border border-white/60 px-6 py-3 text-white hover:bg-white/15">
                <Store className="h-4 w-4" aria-hidden /> Publica tu negocio
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden bg-selva-900 pt-28">
        <TornEdge position="top" color="#17403c" />
        {/* Sol, globo, palmeras y río decorativos */}
        <svg aria-hidden viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-[0.08]">
          <circle cx="930" cy="80" r="46" fill="#f28c38" />
          <path d="M760 40c-16 0-28 12-28 28 0 15 14 28 21 37h14c7-9 21-22 21-37 0-16-12-28-28-28z" fill="#fff" />
          <rect x="753" y="108" width="14" height="9" rx="2" fill="#fff" />
          <g fill="#fff">
            <path d="M120 220c3-40 9-70 22-96l6 2c-11 26-17 56-19 94z" />
            <path d="M146 124c-20-10-42-8-56 5 18-5 36-3 56-5zM146 124c-4-20-20-31-38-31 16 7 27 18 38 31zM146 124c11-18 31-24 49-18-18 2-33 9-49 18zM146 124c20-2 36 9 42 24-13-11-27-18-42-24z" />
            <path d="M1060 220c-2-32-8-58-19-82l6-2c11 24 18 52 20 84z" />
            <path d="M1043 138c-16-9-34-7-46 3 15-4 30-2 46-3zM1043 138c-3-16-15-25-30-25 13 6 22 15 30 25zM1043 138c9-15 25-19 40-14-15 1-27 7-40 14zM1043 138c16-1 29 8 34 20-10-9-22-15-34-20z" />
          </g>
          <path d="M0 205c40-10 80 10 120 0s80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0 80 10 120 0" stroke="#fff" strokeWidth="6" fill="none" />
        </svg>

        <div className="container-tc relative grid gap-12 pb-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="space-y-5">
            <Logo light />
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              Experiencias auténticas con anfitriones locales y el comercio de cada pueblo en un solo lugar. Turismo que se queda en la región.
            </p>
            <p className="flex items-start gap-2 text-sm text-white/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-naranja-300" aria-hidden />
              Villeta, Sasaima y La Vega · Cundinamarca, Colombia
            </p>
            <p className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 shrink-0 text-naranja-300" aria-hidden />
              <a href={`mailto:${correo}`} className="text-white/80 underline-offset-4 transition-colors hover:text-naranja-200 hover:underline">{correo}</a>
            </p>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-white/75 uppercase">
                <Link href="/legal/medios-de-pago" className="transition-colors hover:text-naranja-200">Medios de pago</Link>
              </p>
              <LogosPago />
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {columnas.map((c) => (
              <nav key={c.titulo} aria-label={c.titulo}>
                <h2 className="mb-4 text-sm font-semibold text-naranja-300">{c.titulo}</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.items.map(([href, texto]) => (
                    <li key={href}><Link className={enlace} href={href}>{texto}</Link></li>
                  ))}
                </ul>
              </nav>
            ))}
            <nav aria-label="Destinos">
              <h2 className="mb-4 text-sm font-semibold text-naranja-300">Destinos</h2>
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
                  <span className="block font-semibold text-white">{g.titulo}</span>
                  <span className="text-white/60">{g.texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative border-t border-white/10">
          <p className="container-tc py-4 text-xs leading-relaxed text-white/60">
            <strong className="font-semibold text-white/80">Advertencia:</strong> la explotación y el abuso sexual de menores de edad en Colombia son sancionados penal y administrativamente (Ley 679 de 2001, Ley 1336 de 2009 y Ley 2068 de 2020). TravelCol rechaza toda forma de explotación sexual de niñas, niños y adolescentes en el turismo; denuncia en la Línea 141 del ICBF o al 123. Revisamos el Registro Nacional de Turismo (RNT) de los anfitriones antes de publicar sus experiencias.
          </p>
        </div>
        <div className="relative border-t border-white/10">
          <div className="container-tc flex flex-col items-center justify-between gap-3 py-5 text-center text-xs text-white/55 sm:flex-row sm:text-left">
            <div>
              <p>© {new Date().getFullYear()} TravelCol.online · Turismo local en Cundinamarca</p>
              {datos && (
                <p className="mt-1 text-white/50" data-testid="datos-empresa">
                  {datos.razonSocial} · NIT {datos.nit}
                  {datos.rnt && <> · RNT {datos.rnt}</>}
                  {datos.direccion && <> · {datos.direccion}</>}
                </p>
              )}
            </div>
            <p>
              Pagos procesados por Wompi. TravelCol no almacena datos de tarjetas. ·{' '}
              <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-naranja-200 hover:underline">Superintendencia de Industria y Comercio</a>
            </p>
            <div className="franja-atardecer h-1.5 w-24 rounded-full" aria-hidden />
          </div>
        </div>
      </div>
    </footer>
  );
}
