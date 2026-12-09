import type { ReactNode } from 'react';

/**
 * Renderizador mínimo y seguro (sin HTML) para documentos legales.
 * Soporta: ## título, ### subtítulo, > nota, listas con "- " o "1. ", **negrita** y párrafos.
 * Los ## llevan id para el índice (ver anclaLegal).
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="font-semibold text-selva-900">{part.slice(2, -2)}</strong> : part,
  );
}

export const anclaLegal = (titulo: string) =>
  titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Títulos de nivel 2, para construir un índice. */
export const titulosLegales = (source: string) =>
  source
    .split('\n')
    .filter((l) => l.startsWith('## '))
    .map((l) => l.slice(3).trim());

export function SimpleMarkdown({ source }: { source: string }) {
  const out: ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (para.length) out.push(<p key={out.length}>{inline(para.join(' '))}</p>);
    para = [];
    if (list) {
      const items = list.items.map((it, j) => <li key={j}>{inline(it)}</li>);
      out.push(
        list.ordered ? (
          <ol key={out.length} className="list-decimal space-y-1.5 pl-6 marker:font-semibold marker:text-naranja-700">{items}</ol>
        ) : (
          <ul key={out.length} className="list-disc space-y-1.5 pl-6 marker:text-naranja-500">{items}</ul>
        ),
      );
    }
    list = null;
  };
  for (const raw of source.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    if (line.startsWith('## ')) {
      flush();
      const t = line.slice(3).trim();
      out.push(<h2 key={out.length} id={anclaLegal(t)} className="scroll-mt-28 pt-6 text-xl font-semibold text-selva-900">{t}</h2>);
      continue;
    }
    if (line.startsWith('### ')) {
      flush();
      out.push(<h3 key={out.length} className="pt-2 font-semibold text-selva-900">{line.slice(4).trim()}</h3>);
      continue;
    }
    if (line.startsWith('> ')) {
      flush();
      out.push(<blockquote key={out.length} className="rounded-xl border-l-4 border-miel-500 bg-miel-100 px-4 py-3 text-selva-900">{inline(line.slice(2))}</blockquote>);
      continue;
    }
    const ul = /^- (.*)$/.exec(line);
    const ol = /^\d+\. (.*)$/.exec(line);
    if (ul || ol) {
      if (para.length) {
        out.push(<p key={out.length}>{inline(para.join(' '))}</p>);
        para = [];
      }
      const ordered = !!ol;
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push((ul ?? ol)![1]!);
      continue;
    }
    if (list) flush();
    para.push(line.trim());
  }
  flush();
  return <div className="space-y-4 leading-relaxed text-pizarra">{out}</div>;
}
