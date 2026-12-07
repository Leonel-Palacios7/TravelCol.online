import Link from 'next/link';
import { BadgeCheck, Clock, Lock, MapPin } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Foto } from '@/components/ui/Foto';
import { FOTOS } from '@/lib/fotos';

const BENEFICIOS = [
  { icon: MapPin, titulo: 'Villeta, Sasaima y La Vega', texto: 'Todos los negocios de cada municipio' },
  { icon: Clock, titulo: 'Horarios al día', texto: 'Sabe quién está abierto ahora' },
  { icon: BadgeCheck, titulo: 'Negocios revisados', texto: 'Antes de publicarse' },
  { icon: Lock, titulo: 'Pagos seguros', texto: 'Wompi: tarjeta, PSE, Nequi, Daviplata' },
];

/**
 * Diseño dividido: formulario a la izquierda y paisaje a la derecha con beneficios flotantes.
 * En móvil, una franja con foto encabeza el formulario para no perder la ambientación.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-crema lg:grid-cols-[1fr_1.1fr]">
      <main id="contenido" className="entrada relative flex flex-col px-4 py-6 sm:px-10">
        {/* Halo de color suave detrás del formulario */}
        <div aria-hidden className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-naranja-200/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute right-0 bottom-10 h-56 w-56 rounded-full bg-anil-100/60 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-sm font-medium text-pizarra transition hover:text-naranja-700">← Volver al inicio</Link>
        </div>

        <div className="relative -mx-4 mt-5 h-32 overflow-hidden sm:-mx-10 lg:hidden" aria-hidden>
          <Foto foto={FOTOS.calleColonial} alt="" sizes="100vw" prioridad />
          <div className="absolute inset-0 bg-gradient-to-t from-crema via-crema/30 to-transparent" />
        </div>

        <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 lg:py-10">
          <div className="rounded-[1.75rem] bg-white/90 p-6 shadow-suave ring-1 ring-selva-900/5 backdrop-blur sm:p-8">{children}</div>
        </div>
        <p className="relative text-center text-xs text-pizarra">
          <Link href="/legal/terminos" className="hover:underline">Términos</Link> ·{' '}
          <Link href="/legal/privacidad" className="hover:underline">Privacidad</Link> ·{' '}
          <Link href="/contacto" className="hover:underline">Ayuda</Link>
        </p>
      </main>

      <aside className="relative hidden overflow-hidden bg-naranja-100 lg:block" aria-hidden>
        <Foto foto={FOTOS.heroe} alt="" sizes="55vw" prioridad className="animate-acercamiento" />
        <div className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/20 to-selva-950/40" />
        <ul className="absolute top-10 right-10 left-10 grid grid-cols-2 gap-3">
          {BENEFICIOS.map((b, i) => (
            <li
              key={b.titulo}
              className="animate-subir flex items-start gap-3 rounded-2xl border border-white/20 bg-selva-950/55 p-4 text-white shadow-suave backdrop-blur-md"
              style={{ '--delay': `${300 + i * 120}ms` } as React.CSSProperties}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-naranja-500 text-tinta">
                <b.icon className="h-4 w-4" />
              </span>
              <span className="text-sm">
                <span className="block font-semibold">{b.titulo}</span>
                <span className="text-white/80">{b.texto}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="script text-5xl text-naranja-200">Tu pueblo, a un clic</p>
          <p className="mt-2 max-w-md text-white/85">Encuentra la tienda, la droguería o el hotel que necesitas, y si quieres, vive una experiencia con anfitriones locales.</p>
        </div>
      </aside>
    </div>
  );
}
