import { Fragment } from 'react';

/**
 * Texto que aparece palabra por palabra, desenfocado y subiendo (solo CSS; con «reducir movimiento»
 * se muestra de inmediato). Lectores de pantalla leen la frase completa.
 */
export function TextoRevelado({ texto, inicio = 0, paso = 70, className, clasePalabra }: { texto: string; inicio?: number; paso?: number; className?: string; /** Clase de cada palabra (p. ej. texto-degradado). */ clasePalabra?: string }) {
  const palabras = texto.split(/\s+/).filter(Boolean);
  return (
    <span className={className}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden>
        {palabras.map((p, i) => (
          <Fragment key={i}>
            <span className={clasePalabra ? `palabra-revelada ${clasePalabra}` : 'palabra-revelada'} style={{ animationDelay: `${inicio + i * paso}ms` }}>{p}</span>
            {i < palabras.length - 1 ? ' ' : ''}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
