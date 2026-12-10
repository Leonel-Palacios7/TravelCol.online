import Link from 'next/link';
import { cn } from '@/lib/cn';
import { getT } from '@/lib/i18n/server';

/** Documentos legales y de ayuda, en el orden en que se muestran en el pie y en el centro legal. */
export const DOCS_LEGALES = [
  { href: '/legal', titulo: 'Centro legal', resumen: 'Las normas colombianas que aplican y lo que significan para ti.' },
  { href: '/legal/terminos', titulo: 'Términos y condiciones', resumen: 'Reglas de uso, reservas, pagos y responsabilidades.' },
  { href: '/legal/privacidad', titulo: 'Tratamiento de datos', resumen: 'Qué datos tratamos, para qué y cómo los protegemos.' },
  { href: '/legal/tus-datos', titulo: 'Tus datos personales', resumen: 'Tus derechos de habeas data y cómo ejercerlos.' },
  { href: '/legal/cancelaciones', titulo: 'Cancelaciones y reembolsos', resumen: 'Políticas, retracto y reversión del pago.' },
  { href: '/legal/medios-de-pago', titulo: 'Medios de pago', resumen: 'PSE, Nequi, Daviplata y tarjetas: seguridad y derechos.' },
  { href: '/legal/proveedores', titulo: 'Condiciones para anfitriones', resumen: 'RNT, obligaciones, comisión y liquidaciones.' },
] as const;

/** Menú lateral de los documentos legales. */
export async function LegalNav({ actual }: { actual: string }) {
  const t = await getT();
  return (
    <nav aria-label={t('Documentos legales')} className="rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5">
      <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{t('Documentos')}</p>
      <ul className="space-y-0.5 text-sm">
        {DOCS_LEGALES.map((d) => (
          <li key={d.href}>
            <Link
              href={d.href}
              aria-current={actual === d.href ? 'page' : undefined}
              className={cn(
                'block rounded-lg px-2 py-1.5 transition-colors',
                actual === d.href ? 'bg-naranja-50 font-semibold text-naranja-800' : 'text-selva-900 hover:bg-naranja-50/60 hover:text-naranja-700',
              )}
            >
              {t(d.titulo)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Índice de secciones de un documento. */
export async function IndiceLegal({ items }: { items: Array<{ id: string; titulo: string }> }) {
  if (items.length < 3) return null;
  const t = await getT();
  return (
    <nav aria-label={t('En este documento')} className="rounded-xl2 bg-arena p-4">
      <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{t('En este documento')}</p>
      <ol className="space-y-1 text-sm">
        {items.map((it) => (
          <li key={it.id}>
            <a href={`#${it.id}`} className="block rounded-lg px-2 py-1 text-selva-900 hover:bg-white hover:text-naranja-700">{it.titulo}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Marco de dos columnas para las páginas legales. */
export function LegalLayout({ actual, indice, children }: { actual: string; indice?: Array<{ id: string; titulo: string }>; children: React.ReactNode }) {
  return (
    <div className="container-tc grid gap-8 py-10 lg:grid-cols-[16rem_1fr]">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:pb-2">
        <LegalNav actual={actual} />
        {indice && <div className="hidden lg:block"><IndiceLegal items={indice} /></div>}
      </aside>
      <div className="min-w-0 max-w-3xl">{children}</div>
    </div>
  );
}
