'use client';

import { BadgeCheck } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';
import { cn } from '@/lib/cn';

/** Sello de negocio verificado: la administración revisó su RUT, Cámara de Comercio o RNT. */
export function SelloVerificado({ className, compacto = false }: { className?: string; compacto?: boolean }) {
  const tr = useTr();
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full bg-anil-100 px-2.5 py-0.5 text-xs font-semibold text-anil-700 ring-1 ring-anil-500/30', className)}
      title={tr("TravelCol revisó los documentos legales de este negocio", "TravelCol reviewed this business’s legal documents")}
    >
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
      {compacto ? <span className="sr-only">{tr('Verificado', 'Verified')}</span> : tr('Verificado', 'Verified')}
    </span>
  );
}
