import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { SelectorIdioma, SelectorTema } from '@/components/preferencias/Controles';
import { CalendarCheck, Heart, Lock, MapPin } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Foto } from '@/components/ui/Foto';
import { AuthTabs } from '@/components/forms/AuthTabs';
import { Saludo } from '@/components/forms/Saludo';
import { DESTINOS } from '@/lib/destinos';
import { FOTOS } from '@/lib/fotos';

/** Fotos del panel derecho con su pie: se funden en bucle (18 s) y el pie cambia con la foto. */
const FONDO = [
  { foto: FOTOS.cascada, lugar: 'Villeta', texto: 'Cascadas y quebradas de tierra caliente', tiempo: DESTINOS.villeta?.desdeBogota },
  { foto: FOTOS.cafe, lugar: 'Sasaima', texto: 'Fincas de café, miradores y petroglifos', tiempo: DESTINOS.sasaima?.desdeBogota },
  { foto: FOTOS.fincaPiscina, lugar: 'La Vega', texto: 'Laguna El Tabacal, aventura y piscinas', tiempo: DESTINOS['la-vega']?.desdeBogota },
];

/** Lo justo para quien entra o crea su cuenta: qué gana con ella. */
const VENTAJAS = [
  { icon: CalendarCheck, texto: 'Reserva experiencias y hospedajes en minutos' },
  { icon: Heart, texto: 'Guarda favoritos y recibe sus descuentos' },
  { icon: Lock, texto: 'Pago seguro con Wompi' },
];

/** Diseño dividido: formulario en tarjeta con borde animado a la izquierda y la región en movimiento a la derecha. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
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
          <div className="flex items-center gap-2">
            <Saludo />
            <SelectorIdioma compacto />
            <SelectorTema />
          </div>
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
          <Link href="/legal/terminos" className="hover:underline">{t('Términos')}</Link> ·{' '}
          <Link href="/legal/privacidad" className="hover:underline">{t('Privacidad')}</Link> ·{' '}
          <Link href="/legal/tus-datos" className="hover:underline">{t('Tus datos')}</Link> ·{' '}
          <Link href="/" className="hover:underline">{t('Volver al inicio')}</Link>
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
              <p className="mt-1 font-semibold leading-snug">{t(f.texto)}</p>
              {f.tiempo && <p className="mt-1 text-xs text-white/75">{t(f.tiempo).replace(/^a unos /, 'A unos ').replace(/^about /, 'About ')}</p>}
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="script text-5xl text-naranja-200">{t('Tu municipio, en un solo lugar')}</p>
          <p className="mt-2 max-w-md text-white/85">{t('Villeta, Sasaima y La Vega con gente local.')}</p>
          <ul className="mt-6 grid max-w-md gap-2.5">
            {VENTAJAS.map((v, i) => (
              <li key={v.texto} className="animate-subir flex items-center gap-3 text-sm text-white/90" style={{ '--delay': `${300 + i * 120}ms` } as React.CSSProperties}>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25"><v.icon className="h-3.5 w-3.5 text-miel-300" /></span>
                {t(v.texto)}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
