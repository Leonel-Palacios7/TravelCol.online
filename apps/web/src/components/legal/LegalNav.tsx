import Link from 'next/link';
import { cn } from '@/lib/cn';
import { getTr } from '@/lib/i18n/server';
import { par } from '@/lib/i18n/idioma';

/** Documentos legales y de ayuda, en el orden en que se muestran en el pie y en el centro legal. */
export const DOCS_LEGALES = [
  { href: '/legal', titulo: par("Centro legal", "Legal center"), resumen: par("Las normas colombianas que aplican y lo que significan para ti.", "The Colombian rules that apply and what they mean for you.") },
  { href: '/legal/terminos', titulo: par("Términos y condiciones", "Terms and conditions"), resumen: par("Reglas de uso, reservas, pagos y responsabilidades.", "Rules of use, bookings, payments and responsibilities.") },
  { href: '/legal/privacidad', titulo: par("Tratamiento de datos", "Data processing"), resumen: par("Qué datos tratamos, para qué y cómo los protegemos.", "What data we process, why and how we protect it.") },
  { href: '/legal/tus-datos', titulo: par("Tus datos personales", "Your personal data"), resumen: par("Tus derechos de habeas data y cómo ejercerlos.", "Your data rights and how to exercise them.") },
  { href: '/legal/cancelaciones', titulo: par("Cancelaciones y reembolsos", "Cancellations and refunds"), resumen: par("Políticas, retracto y reversión del pago.", "Policies, withdrawal and payment reversal.") },
  { href: '/legal/medios-de-pago', titulo: par("Medios de pago", "Payment methods"), resumen: par("PSE, Nequi, Daviplata y tarjetas: seguridad y derechos.", "PSE, Nequi, Daviplata and cards: security and rights.") },
  { href: '/legal/proveedores', titulo: par("Condiciones para anfitriones", "Host terms"), resumen: par("RNT, obligaciones, comisión y liquidaciones.", "RNT, obligations, commission and payouts.") },
] as const;

/** Menú lateral de los documentos legales. */
export async function LegalNav({ actual }: { actual: string }) {
  const tr = await getTr();
  return (
    <nav aria-label={tr("Documentos legales", "Legal documents")} className="rounded-xl2 bg-white p-4 shadow-tarjeta ring-1 ring-selva-900/5">
      <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{tr("Documentos", "Documents")}</p>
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
              {tr(d.titulo)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Índice de secciones de un documento. */
export async function IndiceLegal({ items }: { items: Array<{ id: string; titulo: string }> }) {
  const tr = await getTr();
  if (items.length < 3) return null;
  return (
    <nav aria-label={tr("En este documento", "In this document")} className="rounded-xl2 bg-arena p-4">
      <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-pizarra uppercase">{tr("En este documento", "In this document")}</p>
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
