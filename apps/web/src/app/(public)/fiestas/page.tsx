import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, PartyPopper, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { cn } from '@/lib/cn';
import { fiestaDeHoy, hoyBogota, NOMBRE_AMBITO, proximasFiestas, type Ambito, type Fiesta } from '@/lib/fiestas';
import { getIdioma, getT } from '@/lib/i18n/server';
import { LOCALE } from '@/lib/i18n/core';
import { migasJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Calendario de fiestas: festivos de Colombia y fiestas de Villeta, Sasaima y La Vega',
  description: 'Festivos de Colombia, fechas especiales y fiestas de cada municipio: aniversarios, patronos, Reinado Nacional de la Panela y Festival de Tunas.',
  alternates: { canonical: '/fiestas' },
};

const AMBITOS: Ambito[] = ['colombia', 'villeta', 'sasaima', 'la-vega'];
const esAmbito = (v: unknown): v is Ambito => typeof v === 'string' && (AMBITOS as string[]).includes(v);

export default async function FiestasPage({ searchParams }: { searchParams: Promise<{ municipio?: string }> }) {
  const t = await getT();
  const idioma = await getIdioma();
  const sp = await searchParams;
  const filtro = esAmbito(sp.municipio) ? sp.municipio : null;
  const hoy = hoyBogota();
  const todas = proximasFiestas(hoy, 365);
  const lista = filtro ? todas.filter((f) => f.ambito === filtro || (filtro !== 'colombia' && f.ambito === 'colombia' && f.tipo === 'festivo')) : todas;
  const deHoy = fiestaDeHoy(hoy);
  const proxima = deHoy ?? todas.find((f) => f.confirmada && f.fecha > hoy) ?? null;
  const dias = proxima ? Math.round((Date.parse(`${proxima.fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86_400_000) : 0;
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[idioma], { timeZone: 'UTC', ...o }).format(new Date(`${iso}T00:00:00Z`));
  const meses = new Map<string, Fiesta[]>();
  for (const f of lista) meses.set(f.fecha.slice(0, 7), [...(meses.get(f.fecha.slice(0, 7)) ?? []), f]);
  const ETIQUETA = { festivo: t('Festivo'), celebracion: t('Fecha especial'), municipal: t('Fiesta del municipio') } as const;
  const COLOR = { festivo: 'bg-selva-100 text-selva-800 ring-selva-100', celebracion: 'bg-anil-100 text-anil-700 ring-anil-100', municipal: 'bg-naranja-50 text-naranja-700 ring-naranja-200' } as const;
  const FONDO = { festivo: 'bg-selva-900', celebracion: 'bg-anil-600', municipal: 'bg-naranja-600' } as const;

  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Calendario de fiestas', ruta: '/fiestas' }])} />
      <PageHeader eyebrow={t('Calendario de fiestas')} title={t('Fechas especiales de cada municipio y de Colombia')}>
        {t('En cada una, el inicio y el mapa se visten de fiesta: toca el cielo para celebrar.')}
      </PageHeader>

      <section className="container-tc py-10">
        {proxima && (
          <div className="relative overflow-hidden rounded-[2rem] bg-selva-900 p-7 text-white shadow-suave sm:p-9">
            <span aria-hidden className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-naranja-500/25 blur-3xl" />
            <span aria-hidden className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-miel-400/15 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase text-miel-300"><PartyPopper className="h-4 w-4" aria-hidden />{deHoy ? t('Hoy se celebra') : t('Próxima fiesta')}</p>
                <p className="mt-1 text-3xl font-bold sm:text-4xl">{proxima.nombre[idioma]}</p>
                <p className="mt-1 text-white/90">{fmt(proxima.fecha, { weekday: 'long', day: 'numeric', month: 'long' })} · {NOMBRE_AMBITO[proxima.ambito]}</p>
              </div>
              <div className="flex items-center gap-4">
                {!deHoy && (
                  <p className="text-center"><span className="block text-5xl font-bold text-naranja-300">{dias}</span><span className="text-sm text-white/85">{dias === 1 ? t('día') : t('días')}</span></p>
                )}
                <Link href={`/?fiesta=${proxima.id}`} className="btn-primary bg-white text-selva-900 hover:bg-white/90"><Sparkles className="h-4 w-4" aria-hidden />{t('Ver el inicio de fiesta')}</Link>
              </div>
            </div>
          </div>
        )}

        <nav aria-label={t('Filtrar por municipio')} className="mt-8 flex flex-wrap gap-2">
          <Link href="/fiestas" className={cn('chip', !filtro && 'chip-activo')} aria-current={!filtro ? 'page' : undefined}>{t('Todas')}</Link>
          {AMBITOS.map((a) => (
            <Link key={a} href={`/fiestas?municipio=${a}`} className={cn('chip', filtro === a && 'chip-activo')} aria-current={filtro === a ? 'page' : undefined}>{NOMBRE_AMBITO[a]}</Link>
          ))}
        </nav>

        <div className="mt-8 space-y-10">
          {[...meses.entries()].map(([mes, fs]) => (
            <section key={mes} aria-labelledby={`mes-${mes}`}>
              <h2 id={`mes-${mes}`} className="flex items-center gap-2 text-xl font-bold text-selva-900"><CalendarDays className="h-5 w-5 text-naranja-600" aria-hidden /><span className="first-letter:uppercase">{fmt(`${mes}-01`, { month: 'long', year: 'numeric' })}</span></h2>
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {fs.map((f) => (
                  <li key={`${f.id}-${f.fecha}`} className="flex gap-4 rounded-2xl bg-white p-4 shadow-tarjeta ring-1 ring-naranja-100">
                    <div className={cn('grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-center text-white', FONDO[f.tipo])}>
                      {f.confirmada ? (
                        <span><span className="block text-2xl leading-none font-bold">{Number(f.fecha.slice(8, 10))}</span><span className="text-[0.65rem] font-semibold uppercase">{fmt(f.fecha, { weekday: 'short' })}</span></span>
                      ) : (
                        <span className="text-[0.65rem] leading-tight font-semibold uppercase">{fmt(f.fecha, { month: 'short' })}<br />{t('por confirmar')}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn('rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ring-1', COLOR[f.tipo])}>{ETIQUETA[f.tipo]}</span>
                        <span className="text-xs text-pizarra">{NOMBRE_AMBITO[f.ambito]}</span>
                      </div>
                      <p className="mt-1 font-semibold text-selva-900">{f.nombre[idioma]}{f.hasta && f.hasta !== f.fecha ? ` · ${fmt(f.fecha, { day: 'numeric' })}–${fmt(f.hasta, { day: 'numeric', month: 'short' })}` : ''}</p>
                      <p className="text-sm text-pizarra">{f.descripcion[idioma]}</p>
                      {f.confirmada && (
                        <Link href={`/?fiesta=${f.id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline"><Sparkles className="h-3.5 w-3.5" aria-hidden />{t('Así se verá el inicio ese día')}</Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-10 text-xs text-pizarra">{t('Festivos según la Ley 51 de 1983 (se calculan para cada año). Las fiestas con «fecha por confirmar» se anuncian cada año: confírmalas con la alcaldía o en la página de Eventos.')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/eventos" className="btn-primary">{t('Ver próximos eventos')}</Link>
          <Link href="/historia" className="btn-ghost">{t('Historia de cada municipio')}</Link>
        </div>
      </section>
    </>
  );
}
