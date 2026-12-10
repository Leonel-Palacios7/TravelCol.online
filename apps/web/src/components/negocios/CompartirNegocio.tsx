'use client';

import { useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { Check, Share2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Compartir con el menú nativo del teléfono; en escritorio copia el enlace. */
export function CompartirNegocio({ nombre, className }: { nombre: string; className?: string }) {
  const [copiado, setCopiado] = useState(false);
  const tr = useTr();
  const compartir = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try { await navigator.share({ title: nombre, text: `Mira ${nombre} en TravelCol`, url }); } catch { /* cancelado */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch { /* sin permiso de portapapeles */ }
  };
  return (
    <button
      type="button"
      onClick={compartir}
      className={cn('inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold text-selva-900 shadow-sm transition hover:bg-white hover:shadow', className)}
    >
      {copiado ? <Check className="h-4 w-4 text-selva-600" aria-hidden /> : <Share2 className="h-4 w-4 text-naranja-600" aria-hidden />}
      <span aria-live="polite">{copiado ? tr("Enlace copiado", "Link copied") : tr("Compartir", "Share")}</span>
    </button>
  );
}
