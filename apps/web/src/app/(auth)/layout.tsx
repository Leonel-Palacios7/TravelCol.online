import Link from 'next/link';
import { BadgeCheck, Lock, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Foto } from '@/components/ui/Foto';
import { AuthTabs } from '@/components/forms/AuthTabs';
import { Saludo } from '@/components/forms/Saludo';
import { CountUp } from '@/components/motion/CountUp';
import { apiGet } from '@/lib/api-server';
import { FOTOS, type Foto as FotoDatos } from '@/lib/fotos';
import type { BusinessCategoryRow, DestinationRow } from '@/lib/types';
import { getT } from '@/lib/i18n/server';
import type { Diccionario } from '@/lib/i18n/diccionario';

/** Cada foto del panel derecho va con el municipio que representa. */
const FONDO_BASE: Array<{ foto: FotoDatos; lugar: string; frase: keyof Diccionario['auth'] }> = [
  { foto: FOTOS.cascada, lugar: 'Villeta', frase: 'fraseVilleta' },
  { foto: FOTOS.cafe, lugar: 'Sasaima', frase: 'fraseSasaima' },
  { foto: FOTOS.fincaPiscina, lugar: 'La Vega', frase: 'fraseLaVega' },
];

/** Lo esencial para decidir crear la cuenta: tres garantías cortas. */
const GARANTIAS_BASE = [
  { icon: Lock, texto: 'garantiaPago' },
  { icon: BadgeCheck, texto: 'garantiaNegocios' },
  { icon: ShieldCheck, texto: 'garantiaDatos' },
] as const;

/** Cifras reales del catálogo; si la API no responde, el panel se muestra sin ellas. */
async function cifras(t: Diccionario['auth']) {
  try {
    const [destinos, negocios] = await Promise.all([
      apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
      apiGet<BusinessCategoryRow[]>('/business-categories', { auth: false, revalidate: 300 }),
    ]);
    return [
      { valor: negocios.reduce((n, c) => n + c._count.businesses, 0), texto: t.cifraNegocios },
      { valor: destinos.length, texto: t.cifraMunicipios },
    ];
  } catch {
    return [];
  }
}

/** Diseño dividido: formulario en tarjeta a la izquierda y fotos que se funden a la derecha. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = (await getT()).auth;
  const numeros = await cifras(t);
  const FONDO = FONDO_BASE.map((f) => ({ ...f, frase: t[f.frase] as string }));
  const GARANTIAS = GARANTIAS_BASE.map((g) => ({ ...g, texto: t[g.texto] }));
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main id="contenido" tabIndex={-1} className="auth-aurora relative flex flex-col overflow-hidden px-4 py-6 outline-none sm:px-10">
        <span aria-hidden className="auth-orbe auth-orbe-1" />
        <span aria-hidden className="auth-orbe auth-orbe-2" />
        <span aria-hidden className="auth-orbe auth-orbe-3" />
        <div className="relative flex items-center justify-between gap-4">
          <Logo />
          <Link href="/" className="text-sm font-medium text-pizarra transition-colors hover:text-naranja-700">{t.volver}</Link>
        </div>

        {/* En celular el panel de fotos no cabe: franja compacta con el municipio rotando. */}
        <div className="relative mx-auto mt-6 w-full max-w-md overflow-hidden rounded-3xl lg:hidden" aria-hidden>
          <div className="relative h-28">
            {FONDO.map((f, i) => (
              <div key={f.foto.id} className="auth-fundido absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
                <Foto foto={f.foto} alt="" sizes="(max-width: 448px) 100vw, 448px" className="animate-acercamiento" />
                <span className="absolute inset-0 bg-gradient-to-r from-selva-950/80 to-selva-950/10" />
                <span className="absolute inset-y-0 left-5 flex flex-col justify-center text-white">
                  <span className="script text-3xl text-naranja-200">{f.lugar}</span>
                  <span className="text-xs text-white/85">{f.frase}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 lg:py-10">
          <div className="auth-tarjeta rounded-[2rem] bg-white/90 p-6 shadow-suave ring-1 ring-naranja-100 backdrop-blur-xl sm:p-8">
            <div className="mb-3 flex justify-center"><Saludo /></div>
            <AuthTabs />
            {children}
          </div>
          {numeros.length > 0 && (
            <dl className="mx-auto mt-6 grid w-full max-w-xs grid-cols-2 gap-3 text-center">
              {numeros.map((n, i) => (
                <div key={n.texto} className="animate-subir flex flex-col rounded-2xl bg-white/70 px-2 py-3 ring-1 ring-naranja-100 backdrop-blur" style={{ '--delay': `${500 + i * 120}ms` } as React.CSSProperties}>
                  <dt className="order-2 text-[11px] text-pizarra">{n.texto}</dt>
                  <dd className="order-1"><CountUp valor={n.valor} className="block text-xl font-bold text-selva-900" /></dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <p className="relative text-center text-xs text-pizarra">
          <Link href="/legal/terminos" className="hover:underline">{t.terminos}</Link> ·{' '}
          <Link href="/legal/privacidad" className="hover:underline">{t.datos}</Link> ·{' '}
          <Link href="/legal/medios-de-pago" className="hover:underline">{t.medios}</Link>
        </p>
      </main>

      <aside className="relative hidden overflow-hidden bg-naranja-100 lg:block" aria-hidden>
        {FONDO.map((f, i) => (
          <div key={f.foto.id} className="auth-fundido absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
            <Foto foto={f.foto} alt="" sizes="55vw" prioridad={i === 0} className="animate-acercamiento" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-selva-950/90 via-selva-950/25 to-selva-950/10" />

        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <div className="relative h-24">
            {FONDO.map((f, i) => (
              <p key={f.lugar} className="auth-fundido auth-leyenda absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
                <span className="script block text-5xl text-naranja-200">{f.lugar}</span>
                <span className="mt-1 block text-lg text-white/90">{f.frase}</span>
              </p>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap gap-2">
            {GARANTIAS.map((g) => (
              <li key={g.texto} className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-sm ring-1 ring-white/20 backdrop-blur-md">
                <g.icon className="h-4 w-4 text-naranja-300" />
                {g.texto}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex gap-2">
            {FONDO.map((f, i) => (
              <span key={f.lugar} className="auth-progreso h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <span className="block h-full origin-left bg-naranja-400" style={{ animationDelay: `${i * 6}s` }} />
              </span>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
