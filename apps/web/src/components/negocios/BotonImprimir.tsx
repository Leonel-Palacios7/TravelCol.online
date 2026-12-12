'use client';

import { Printer } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';

/** Abre el diálogo de impresión del navegador (solo se imprime la hoja del QR, ver @media print en globals.css). */
export function BotonImprimir() {
  const tr = useTr();
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary" data-testid="imprimir-qr">
      <Printer className="h-4 w-4" aria-hidden />
      {tr('Imprimir', 'Print')}
    </button>
  );
}
