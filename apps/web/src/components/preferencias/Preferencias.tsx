'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { horario, traductor, type Idioma, type T } from '@/lib/i18n/core';

const Ctx = createContext<Idioma>('es');

/** Comparte el idioma de la página con los componentes de cliente. */
export function IdiomaProvider({ idioma, children }: { idioma: Idioma; children: ReactNode }) {
  return <Ctx.Provider value={idioma}>{children}</Ctx.Provider>;
}

export function useIdioma(): Idioma {
  return useContext(Ctx);
}

export function useT(): T {
  const idioma = useContext(Ctx);
  return useMemo(() => traductor(idioma), [idioma]);
}

/** Traductor de los textos de horario (ver lib/i18n/core.ts). */
export function useHorario(): (s: string) => string {
  const idioma = useContext(Ctx);
  return useMemo(() => (s: string) => horario(idioma, s), [idioma]);
}
