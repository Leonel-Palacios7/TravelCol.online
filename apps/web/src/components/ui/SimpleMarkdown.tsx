import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Renderizador mínimo y seguro (nunca inyecta HTML) para documentos legales.
 * Soporta: ## títulos, párrafos, listas con «-» o «1.», tablas con «|», citas «>»,
 * **negrita** y enlaces [texto](/ruta) solo a rutas internas o https.
 */
function inline(text: string, keyBase = ''): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, i) => {
    const key = `${keyBase}${i}`;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key} className="font-semibold text-selva-900">{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      if (href!.startsWith('/')) return <Link key={key} href={href!} className="font-medium text-naranja-700 underline underline-offset-2 hover:text-naranja-800">{label}</Link>;
      if (href!.startsWith('https://')) return <a key={key} href={href} rel="noopener noreferrer" target="_blank" className="font-medium text-naranja-700 underline underline-offset-2 hover:text-naranja-800">{label}</a>;
      return label;
    }
    return part;
  });
}

/** Ancla estable para un título "## …" (índice lateral de los documentos legales). */
export const anclaLegal = (titulo: string) =>
  titulo
    .replace(/\*\*|\[([^\]]+)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Títulos de nivel 2, para construir un índice. */
export const titulosLegales = (source: string) =>
  source
    .split('\n')
    .filter((l) => l.startsWith('## '))
    .map((l) => l.slice(3).trim().replace(/\*\*/g, ''));

const esLista = (l: string) => /^(- |\d+\. )/.test(l);
const esTabla = (l: string) => l.startsWith('|');
const celdas = (l: string) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function Bloque({ lineas, k }: { lineas: string[]; k: string }) {
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lineas.length) {
    const l = lineas[i]!;
    if (l.startsWith('## ')) {
      out.push(<h2 key={`${k}h${i}`} id={anclaLegal(l.slice(3))} className="mt-8 scroll-mt-28 text-xl font-semibold text-selva-900">{inline(l.slice(3))}</h2>);
      i++;
    } else if (esLista(l)) {
      const ordenada = /^\d+\. /.test(l);
      const items: string[] = [];
      while (i < lineas.length && esLista(lineas[i]!)) items.push(lineas[i++]!.replace(/^(- |\d+\. )/, ''));
      const Tag = ordenada ? 'ol' : 'ul';
      out.push(
        <Tag key={`${k}l${i}`} className={ordenada ? 'list-decimal space-y-1.5 pl-6 marker:font-semibold marker:text-naranja-600' : 'list-disc space-y-1.5 pl-6 marker:text-naranja-500'}>
          {items.map((it, j) => <li key={j}>{inline(it, `${j}-`)}</li>)}
        </Tag>,
      );
    } else if (esTabla(l)) {
      const filas: string[] = [];
      while (i < lineas.length && esTabla(lineas[i]!)) filas.push(lineas[i++]!);
      const [cab, , ...cuerpo] = filas;
      out.push(
        <div key={`${k}t${i}`} className="overflow-x-auto rounded-xl ring-1 ring-selva-900/10">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-naranja-50 text-selva-900">
              <tr>{celdas(cab!).map((c, j) => <th key={j} scope="col" className="px-3 py-2 font-semibold">{inline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {cuerpo.map((f, j) => (
                <tr key={j} className="border-t border-selva-900/5">{celdas(f).map((c, m) => <td key={m} className="px-3 py-2">{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (l.startsWith('> ')) {
      out.push(<blockquote key={`${k}q${i}`} className="rounded-xl border-l-4 border-miel-500 bg-miel-100 px-4 py-3 text-selva-900">{inline(l.slice(2))}</blockquote>);
      i++;
    } else {
      const texto: string[] = [];
      while (i < lineas.length && !lineas[i]!.startsWith('## ') && !esLista(lineas[i]!) && !esTabla(lineas[i]!) && !lineas[i]!.startsWith('> ')) texto.push(lineas[i++]!);
      out.push(<p key={`${k}p${i}`}>{inline(texto.join(' '))}</p>);
    }
  }
  return <>{out}</>;
}

export function SimpleMarkdown({ source }: { source: string }) {
  const bloques = source.split(/\n{2,}/);
  return (
    <div className="space-y-4 leading-relaxed text-pizarra">
      {bloques.map((b, i) => <Bloque key={i} k={`${i}-`} lineas={b.split('\n')} />)}
    </div>
  );
}
