'use client';

import { useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { api } from '@/lib/api-client';

/** Muestra el número completo de una cuenta para cotejarlo con el certificado bancario (queda auditado). */
export function RevelarCuenta({ id }: { id: string }) {
  const [datos, setDatos] = useState<{ accountNumber: string; legalId: string } | null>(null);
  const [cargando, setCargando] = useState(false);
  if (datos) return <span className="font-mono text-xs">Cuenta {datos.accountNumber} · Doc. {datos.legalId}</span>;
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 text-xs font-semibold text-naranja-700 hover:underline"
      disabled={cargando}
      onClick={async () => {
        setCargando(true);
        try { setDatos(await api(`/admin/payout-accounts/${id}/reveal`, { method: 'POST' })); } finally { setCargando(false); }
      }}
    >
      {cargando ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}Ver datos completos
    </button>
  );
}
