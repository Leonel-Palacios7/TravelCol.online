// Revisa que cada texto marcado con t('…') / tr('…') tenga su traducción en src/lib/i18n/en.ts.
// Uso: node scripts/i18n-check.mjs   (sale con código 1 si falta alguna)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const en = readFileSync(join(raiz, 'lib/i18n/en.ts'), 'utf8');
const claves = new Set([...en.matchAll(/^\s*("(?:[^"\\]|\\.)*"):/gm)].map((m) => JSON.parse(m[1])));
const faltan = new Map();
const recorrer = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) recorrer(p);
    else if (/\.tsx?$/.test(f) && !p.includes('i18n')) {
      const s = readFileSync(p, 'utf8');
      for (const m of s.matchAll(/\btr?\('((?:[^'\\]|\\.)+)'/g)) {
        const k = m[1].replace(/\\'/g, "'");
        if (!claves.has(k) && !/^\d+ \/ mínimo/.test(k)) faltan.set(k, p.slice(raiz.length));
      }
    }
  }
};
recorrer(raiz);
for (const [k, p] of faltan) console.log(`falta: ${JSON.stringify(k)}  (${p})`);
console.log(faltan.size ? `${faltan.size} textos sin traducir` : `OK: ${claves.size} textos traducidos`);
process.exit(faltan.size ? 1 : 0);
