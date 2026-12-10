'use client';

import { Languages } from 'lucide-react';
import { useIdioma } from '@/lib/i18n/cliente';

/**
 * Los textos legales solo valen en español (versión revisada para Colombia). En inglés se avisa
 * en vez de traducir: una traducción sin revisión jurídica podría prometer algo distinto.
 */
export function AvisoSoloEspanol() {
  if (useIdioma() !== 'en') return null;
  return (
    <p role="note" lang="en" className="container-tc mt-6 flex items-start gap-2 rounded-xl bg-anil-100 p-4 text-sm text-tinta ring-1 ring-anil-500/30">
      <Languages className="mt-0.5 h-4 w-4 shrink-0 text-anil-700" aria-hidden />
      Our legal documents are available in Spanish only. The Spanish version is the one that applies under Colombian law; an English translation will be added after legal review.
    </p>
  );
}
