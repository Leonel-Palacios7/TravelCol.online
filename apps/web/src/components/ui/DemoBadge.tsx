'use client';

import { useTr } from '@/lib/i18n/cliente';

export function DemoBadge({ className = '' }: { className?: string }) {
  const tr = useTr();
  return (
    <span
      title={tr("Contenido de demostración: no corresponde a un proveedor ni a un precio real", "Demo content: not a real provider or price")}
      className={`inline-flex items-center rounded-full bg-anil-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase ${className}`}
    >
      Demo
    </span>
  );
}
