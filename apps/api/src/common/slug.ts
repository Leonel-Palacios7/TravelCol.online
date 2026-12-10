import { humanCode } from './crypto';

/** Quita guiones al inicio y al final sin expresiones regulares (evita retrocesos costosos). */
function trimDashes(s: string) {
  let a = 0;
  let b = s.length;
  while (a < b && s[a] === '-') a++;
  while (b > a && s[b - 1] === '-') b--;
  return s.slice(a, b);
}

export function slugify(input: string): string {
  const base = input
    .slice(0, 300)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return trimDashes(base).slice(0, 100);
}

export const uniqueSlug = (input: string) => `${slugify(input)}-${humanCode(5).toLowerCase()}`;
