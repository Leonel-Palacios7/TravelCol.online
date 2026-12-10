'use client';

import { BadgeCheck, Globe, Truck } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';
import { ONLINE_COVERAGE_LABELS, type OnlineCoverage } from '@travelcol/contracts';

/** Sello de dominio verificado (el negocio publicó el registro TXT en su DNS). */
export function SelloDominio({ className = '' }: { className?: string }) {
  const tr = useTr();
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-anil-100 px-2.5 py-0.5 text-xs font-semibold text-anil-700 ${className}`} title={tr("El negocio demostró que el dominio es suyo", "The business proved the domain is theirs")} data-testid="sello-dominio">
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden />{tr('Dominio verificado', 'Verified domain')}
    </span>
  );
}

export function ChipEnLinea() {
  const tr = useTr();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-anil-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm" data-testid="chip-en-linea">
      <Globe className="h-3.5 w-3.5" aria-hidden />{tr('En línea', 'Online')}
    </span>
  );
}

const COBERTURA_EN: Record<OnlineCoverage, string> = { MUNICIPIO: 'its town', DEPARTAMENTO: 'all of Cundinamarca', NACIONAL: 'all of Colombia' };

export function Cobertura({ value, className = '' }: { value?: OnlineCoverage | null; className?: string }) {
  const tr = useTr();
  if (!value) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-selva-700 ${className}`}>
      <Truck className="h-3.5 w-3.5" aria-hidden />{tr('Atiende: ', 'Serves: ')}{tr(ONLINE_COVERAGE_LABELS[value], COBERTURA_EN[value])}
    </span>
  );
}
