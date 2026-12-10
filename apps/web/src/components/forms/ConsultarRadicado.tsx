'use client';

import { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import type { PqrType } from '@travelcol/contracts';
import { useT, useTr } from '@/lib/i18n/cliente';
import { api } from '@/lib/api-client';
import { formatDate, formatFechaCivil } from '@/lib/format';
import { FormAlert } from './Field';
import { mensajeError } from './ContactForm';

interface Estado {
  radicado: string; type: PqrType; subject: string; status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  response: string | null; createdAt: string; closedAt: string | null; dueDate: string;
}

const ESTADO: Record<Estado['status'], string> = {
  OPEN: 'bg-miel-100 text-tinta',
  IN_PROGRESS: 'bg-anil-100 text-anil-700',
  CLOSED: 'bg-selva-100 text-selva-800',
};

/** Consulta del estado de un radicado PQR con su número y el correo con que se radicó. */
export function ConsultarRadicado({ correo }: { correo: string }) {
  const [radicado, setRadicado] = useState('');
  const [email, setEmail] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const t = useT().contacto;
  const tr = useTr();

  return (
    <section id="consultar" className="card scroll-mt-28 p-6 sm:p-8" aria-labelledby="consultar-titulo">
      <h2 id="consultar-titulo" className="text-xl font-semibold text-selva-900">{t.consultarTitulo}</h2>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.3fr_auto] sm:items-end"
        onSubmit={async (ev) => {
          ev.preventDefault();
          setCargando(true);
          setError(null);
          setEstado(null);
          try {
            setEstado(await api<Estado>('/support/tickets/status', { body: { radicado: radicado.trim(), email: email.trim() } }));
          } catch (err) {
            setError(mensajeError(err, correo, t));
          } finally {
            setCargando(false);
          }
        }}
      >
        <label className="block">
          <span className="label">{t.radicado}</span>
          <input className="input font-mono uppercase" placeholder="PQR-XXXXXXXX" required value={radicado} onChange={(e) => setRadicado(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">{t.correoRadicado}</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button type="submit" className="btn-ghost" disabled={cargando}>
          {cargando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}{t.consultar}
        </button>
      </form>
      {error && <div className="mt-4"><FormAlert>{error}</FormAlert></div>}
      {estado && (
        <div className="mt-5 space-y-2 rounded-2xl bg-arena p-5 text-sm" data-testid="estado-radicado" role="status">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-selva-900">{estado.radicado}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ESTADO[estado.status]}`}>{t.estados[estado.status]}</span>
            <span className="text-pizarra">{t.tipos[estado.type]} · {t.radicadaEl} {formatDate(estado.createdAt, tr.idioma)}</span>
          </p>
          <p className="font-medium text-selva-900">{estado.subject}</p>
          {estado.status === 'CLOSED' ? (
            <p className="whitespace-pre-line rounded-xl bg-white p-3"><strong>{t.respuesta}</strong> {estado.response ?? t.respondimosCorreo}</p>
          ) : (
            <p className="text-pizarra">{t.plazoRespuestaA} <strong className="text-tinta">{formatFechaCivil(estado.dueDate, tr.idioma)}</strong>.</p>
          )}
        </div>
      )}
    </section>
  );
}
