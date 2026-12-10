'use client';

import { createContext, useContext, useMemo } from 'react';
import { traductor, type Idioma } from './idioma';
import { DICCIONARIOS, type Diccionario } from './diccionario';

const Contexto = createContext<Idioma>('es');

export function IdiomaProvider({ idioma, children }: { idioma: Idioma; children: React.ReactNode }) {
  return <Contexto.Provider value={idioma}>{children}</Contexto.Provider>;
}

export const useIdioma = () => useContext(Contexto);
export const useT = (): Diccionario => DICCIONARIOS[useContext(Contexto)];
/** Traductor en línea para componentes de cliente: `tr('Hola', 'Hello')`. */
export const useTr = () => { const idioma = useContext(Contexto); return useMemo(() => traductor(idioma), [idioma]); };
