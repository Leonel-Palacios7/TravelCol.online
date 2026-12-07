import Link from 'next/link';
import { BadgeCheck, Clock, Lock } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Foto } from '@/components/ui/Foto';
import { AuthTabs } from '@/components/forms/AuthTabs';
import { FOTOS } from '@/lib/fotos';

const FONDO = [FOTOS.cascada, FOTOS.calleColonial, FOTOS.fincaPiscina];

const VENTAJAS = [
  { icon: Clock, texto: 'Negocios de cada municipio con horario y WhatsApp' },
  { icon: BadgeCheck, texto: 'Anfitriones y comercios revisados antes de publicarse' },
  { icon: Lock, texto: 'Pagos seguros con Wompi: tarjeta, PSE, Nequi y Daviplata' },
];

/** Diseño dividido: formulario en tarjeta a la izquierda y fotos que se funden a la derecha. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main id="contenido" tabIndex={-1} className="relative flex flex-col overflow-hidden px-4 py-6 outline-none sm:px-10">
        <span aria-hidden className="animate-flotar absolute -top-24 -left-24 h-72 w-72 rounded-full bg-naranja-100 blur-3xl" />
        <span aria-hidden className="absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-anil-100 blur-3xl" />
        <div className="relative">
          <Logo />
        </div>
        <div className="entrada relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="rounded-[2rem] bg-white/85 p-6 shadow-suave ring-1 ring-naranja-100 backdrop-blur sm:p-8">
            <AuthTabs />
            {children}
          </div>
        </div>
        <p className="relative text-center text-xs text-pizarra">
          <Link href="/legal/terminos" className="hover:underline">Términos</Link> ·{' '}
          <Link href="/legal/privacidad" className="hover:underline">Privacidad</Link> ·{' '}
          <Link href="/" className="hover:underline">Volver al inicio</Link>
        </p>
      </main>
      <aside className="relative hidden overflow-hidden bg-naranja-100 lg:block" aria-hidden>
        {FONDO.map((f, i) => (
          <div key={f.id} className="auth-fundido absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
            <Foto foto={f} alt="" sizes="55vw" prioridad={i === 0} className="animate-acercamiento" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-selva-950/85 via-selva-950/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="script text-5xl text-naranja-200">Tu municipio, en un solo lugar</p>
          <p className="mt-2 max-w-md text-white/85">Villeta, Sasaima y La Vega: encuentra lo que necesitas y vive la región con gente local.</p>
          <ul className="mt-6 max-w-md space-y-2.5">
            {VENTAJAS.map((v, i) => (
              <li key={v.texto} className="animate-subir flex items-center gap-3 rounded-2xl bg-white/12 px-4 py-3 text-sm ring-1 ring-white/20 backdrop-blur-md" style={{ '--delay': `${300 + i * 150}ms` } as React.CSSProperties}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-naranja-500 text-tinta"><v.icon className="h-4 w-4" /></span>
                {v.texto}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
