import Link from 'next/link';
import { BadgeCheck, Clock, Lock, MapPin, Percent, Sparkles } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Foto } from '@/components/ui/Foto';
import { AuthTabs } from '@/components/forms/AuthTabs';
import { Saludo } from '@/components/forms/Saludo';
import { apiGet } from '@/lib/api-server';
import { DESTINOS } from '@/lib/destinos';
import { FOTOS } from '@/lib/fotos';
import type { DestinationRow } from '@/lib/types';

/** Fotos del panel derecho con su pie: se funden en bucle (18 s) y el pie cambia con la foto. */
const FONDO = [
  { foto: FOTOS.cascada, lugar: 'Villeta', texto: 'Cascadas y quebradas de tierra caliente', tiempo: DESTINOS.villeta?.desdeBogota },
  { foto: FOTOS.cafe, lugar: 'Sasaima', texto: 'Fincas de café, miradores y petroglifos', tiempo: DESTINOS.sasaima?.desdeBogota },
  { foto: FOTOS.fincaPiscina, lugar: 'La Vega', texto: 'Laguna El Tabacal, aventura y piscinas', tiempo: DESTINOS['la-vega']?.desdeBogota },
];

const VENTAJAS = [
  { icon: Clock, texto: 'Negocios de cada municipio con horario y WhatsApp' },
  { icon: BadgeCheck, texto: 'Anfitriones con RNT y comercios revisados' },
  { icon: Percent, texto: 'Descuentos que se aplican solos al pagar' },
  { icon: Lock, texto: 'Pagos seguros con Wompi: tarjeta, PSE, Nequi y Daviplata' },
];

async function cifras() {
  const d = await apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 600 }).catch(() => []);
  return {
    municipios: d.length,
    experiencias: d.reduce((n, x) => n + (x._count.services ?? 0), 0),
    negocios: d.reduce((n, x) => n + (x._count.businesses ?? 0), 0),
  };
}

/** Diseño dividido: formulario en tarjeta con borde animado a la izquierda y la región en movimiento a la derecha. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const c = await cifras();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main id="contenido" tabIndex={-1} className="relative flex flex-col overflow-hidden px-4 py-6 outline-none sm:px-10">
        <span aria-hidden className="auth-burbuja absolute -top-24 -left-24 h-72 w-72 rounded-full bg-naranja-100 blur-3xl" />
        <span aria-hidden className="auth-burbuja absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-anil-100 blur-3xl [animation-delay:-6s]" />
        <span aria-hidden className="auth-burbuja absolute top-1/3 left-1/2 h-40 w-40 rounded-full bg-miel-100 blur-3xl [animation-delay:-11s]" />
        {/* Ruta punteada con un punto que viaja: la idea de "salir de Bogotá". */}
        <svg aria-hidden viewBox="0 0 400 600" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
          <path id="auth-ruta" d="M-20 520 C 80 470, 60 360, 170 330 S 320 260, 300 140 S 360 40, 430 20" fill="none" stroke="#ffb987" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
          <circle r="5" fill="#e0762a" className="auth-viajero">
            <animateMotion dur="14s" repeatCount="indefinite" rotate="auto"><mpath href="#auth-ruta" /></animateMotion>
          </circle>
        </svg>
        <div className="relative flex items-center justify-between">
          <Logo />
          <Saludo />
        </div>

        {/* En el celular el panel de fotos no se ve: una tira de la región se desplaza sola. */}
        <div aria-hidden className="relative mt-5 -mx-4 overflow-hidden lg:hidden">
          <div className="auth-tira flex w-max gap-3 px-4">
            {[...FONDO, ...FONDO].map((f, i) => (
              <div key={i} className="relative h-20 w-36 shrink-0 overflow-hidden rounded-2xl shadow-tarjeta">
                <Foto foto={f.foto} alt="" sizes="144px" />
                <span className="absolute inset-0 bg-gradient-to-t from-selva-950/70 to-transparent" />
                <span className="absolute bottom-1.5 left-2 flex items-center gap-1 text-xs font-semibold text-white"><MapPin className="h-3 w-3" />{f.lugar}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="entrada relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <div className="auth-borde rounded-[2rem] p-[1.5px] shadow-suave">
            <div className="rounded-[calc(2rem-1.5px)] bg-white/92 p-6 backdrop-blur sm:p-8">
              <AuthTabs />
              {children}
            </div>
          </div>
        </div>
        <p className="relative text-center text-xs text-pizarra">
          <Link href="/legal/terminos" className="hover:underline">Términos</Link> ·{' '}
          <Link href="/legal/privacidad" className="hover:underline">Privacidad</Link> ·{' '}
          <Link href="/legal/tus-datos" className="hover:underline">Tus datos</Link> ·{' '}
          <Link href="/" className="hover:underline">Volver al inicio</Link>
        </p>
      </main>

      <aside className="relative hidden overflow-hidden bg-naranja-100 lg:block" aria-hidden>
        {FONDO.map((f, i) => (
          <div key={f.foto.id} className="auth-fundido absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
            <Foto foto={f.foto} alt="" sizes="55vw" prioridad={i === 0} className="animate-acercamiento" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-selva-950/90 via-selva-950/25 to-selva-950/10" />

        {/* Tarjeta postal: cambia de municipio junto con la foto. */}
        <div className="absolute top-10 right-10 h-28 w-72">
          {FONDO.map((f, i) => (
            <div key={f.lugar} className="auth-fundido auth-postal absolute inset-0 rounded-3xl bg-selva-950/55 p-5 text-white ring-1 ring-white/25 backdrop-blur-md" style={{ animationDelay: `${i * 6}s` }}>
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-miel-300 uppercase"><MapPin className="h-3.5 w-3.5" />{f.lugar}</p>
              <p className="mt-1 font-semibold leading-snug">{f.texto}</p>
              {f.tiempo && <p className="mt-1 text-xs text-white/75">{f.tiempo.replace(/^a unos /, 'A unos ')}</p>}
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="script text-5xl text-naranja-200">Tu municipio, en un solo lugar</p>
          <p className="mt-2 max-w-md text-white/85">Villeta, Sasaima y La Vega: encuentra lo que necesitas y vive la región con gente local.</p>
          {c.municipios > 0 && (
            <dl className="mt-6 flex max-w-md gap-3">
              {[
                ['Municipios', c.municipios],
                ['Experiencias', c.experiencias],
                ['Negocios', c.negocios],
              ].map(([k, v], i) => (
                <div key={k} className="animate-subir flex-1 rounded-2xl bg-white/12 px-4 py-3 ring-1 ring-white/20 backdrop-blur-md" style={{ '--delay': `${200 + i * 120}ms` } as React.CSSProperties}>
                  <dd className="text-2xl font-bold text-miel-300">{v}</dd>
                  <dt className="text-xs text-white/75">{k}</dt>
                </div>
              ))}
            </dl>
          )}
          <ul className="mt-4 grid max-w-md gap-2">
            {VENTAJAS.map((v, i) => (
              <li key={v.texto} className="animate-subir flex items-center gap-3 rounded-2xl bg-white/12 px-4 py-2.5 text-sm ring-1 ring-white/20 backdrop-blur-md transition-transform duration-300 hover:translate-x-1" style={{ '--delay': `${560 + i * 130}ms` } as React.CSSProperties}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-naranja-500 text-tinta"><v.icon className="h-4 w-4" /></span>
                {v.texto}
              </li>
            ))}
          </ul>
          <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-white/60"><Sparkles className="h-3.5 w-3.5 text-miel-300" />Crear tu cuenta es gratis y toma menos de un minuto.</p>
        </div>
      </aside>
    </div>
  );
}
