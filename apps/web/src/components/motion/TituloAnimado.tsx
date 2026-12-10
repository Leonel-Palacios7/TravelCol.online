'use client';

import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

/**
 * Título que aparece palabra por palabra (desenfoque → nítido). El texto completo está en el HTML
 * desde el servidor, así que buscadores y lectores de pantalla lo leen igual; con «reducir
 * movimiento» se muestra quieto.
 */
export function TituloAnimado({ partes, retraso = 0.2 }: { partes: Array<{ texto: string; className?: string }>; retraso?: number }) {
  const quieto = useReducedMotion();
  let i = 0;
  return (
    <LazyMotion features={domAnimation} strict>
      {partes.map((p, k) => (
        <span key={k} className={p.className}>
          {p.texto.split(' ').filter(Boolean).map((w, j, arr) => {
            const n = i++;
            return (
              <m.span
                key={j}
                className="inline-block"
                initial={quieto ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.6, delay: retraso + n * 0.07, ease: [0.22, 1, 0.36, 1] }}
              >
                {w}{j < arr.length - 1 || k < partes.length - 1 ? ' ' : ''}
              </m.span>
            );
          })}
        </span>
      ))}
    </LazyMotion>
  );
}
