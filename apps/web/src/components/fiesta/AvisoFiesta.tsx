import { PartyPopper } from 'lucide-react';

/** Aviso del modo fiesta en el héroe del inicio (va en el flujo, encima del título, sin taparlo). */
export function AvisoFiesta({ titulo, detalle, llamado = 'toca el cielo para celebrar' }: { titulo: string; detalle?: string; llamado?: string }) {
  return (
    <div className="relative z-[2] mb-4" role="status">
      <p className="animate-subir inline-flex max-w-[min(100%,26rem)] items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-left text-sm font-semibold text-selva-900 shadow-suave backdrop-blur" data-testid="aviso-fiesta">
        <PartyPopper className="h-4 w-4 shrink-0 text-naranja-600" aria-hidden />
        <span>{titulo}{detalle ? ` · ${detalle}` : ''} · <span className="text-naranja-700">{llamado}</span></span>
      </p>
    </div>
  );
}
