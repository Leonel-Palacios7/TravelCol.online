'use client';

import { BadgeCheck } from 'lucide-react';
import { useT } from '@/components/preferencias/Preferencias';
import { cn } from '@/lib/cn';

/** Sello de negocio verificado: la administración revisó su RUT, Cámara de Comercio o RNT. */
export function SelloVerificado({ className, compacto = false }: { className?: string; compacto?: boolean }) {
  const t = useT();
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full bg-anil-100 px-2.5 py-0.5 text-xs font-semibold text-anil-700 ring-1 ring-anil-500/30', className)}
      title={t('TravelCol revisó los documentos legales de este negocio')}
    >
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
      {compacto ? <span className="sr-only">{t('Verificado')}</span> : t('Verificado')}
    </span>
  );
}
