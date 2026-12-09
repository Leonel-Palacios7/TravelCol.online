'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Gift } from 'lucide-react';
import { BILLING_TERMS, MAX_BILLING_MONTHS, WELCOME_BONUS_MONTHS } from '@travelcol/contracts';
import { formatCOP } from '@/lib/format';
import type { PlanRow } from '@/lib/types';

/**
 * Elige por cuántos meses pagar cada vez (1, 6, 12, 24, 36, 48 o la cantidad que quieras) y mira el
 * total de cada plan. Sin descuento por pagar más meses: precio mensual × meses.
 */
export function PlazoPlanes({ plans }: { plans: PlanRow[] }) {
  const [meses, setMeses] = useState(1);
  const valido = Number.isInteger(meses) && meses >= 1 && meses <= MAX_BILLING_MONTHS;
  return (
    <div className="reveal mx-auto mt-8 max-w-4xl rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5" data-testid="plazo-planes">
      <p className="flex items-start gap-2 rounded-xl bg-naranja-100 p-3 text-sm text-tinta">
        <Gift className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
        <span><strong>¡Bienvenido!</strong> Por ser negocio nuevo, la plataforma te regala <strong>{WELCOME_BONUS_MONTHS} mes adicional</strong> en el plan que escojas, con tu primer pago.</span>
      </p>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-selva-900">¿Por cuántos meses quieres pagar?</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {BILLING_TERMS.map((m) => (
            <button key={m} type="button" onClick={() => setMeses(m)} aria-pressed={meses === m} className={meses === m ? 'chip chip-activo' : 'chip'}>
              {m === 1 ? '1 mes' : `${m} meses`}
            </button>
          ))}
          <label className="flex items-center gap-2 text-sm text-pizarra">
            o elige:
            <input type="number" min={1} max={MAX_BILLING_MONTHS} value={meses} onChange={(e) => setMeses(Number(e.target.value))} className="input w-24" aria-label="Cantidad de meses" />
          </label>
        </div>
        {!valido && <p className="field-error">Elige entre 1 y {MAX_BILLING_MONTHS} meses.</p>}
      </fieldset>
      {valido && (
        <ul className="mt-5 grid gap-3 sm:grid-cols-3" aria-live="polite">
          {plans.map((p) => (
            <li key={p.id} className="rounded-xl bg-crema p-4 ring-1 ring-selva-900/5">
              <p className="text-sm font-semibold text-selva-900">{p.name}</p>
              <p className="mt-1 text-2xl font-bold text-selva-900">{formatCOP(p.priceCop * meses)}</p>
              <p className="text-xs text-pizarra">{formatCOP(p.priceCop)} × {meses} {meses === 1 ? 'mes' : 'meses'} · publicado {meses + WELCOME_BONUS_MONTHS} meses el primer pago</p>
              <Link href={`/cuenta/negocios/nuevo?plan=${p.slug}&meses=${meses}`} className="mt-3 inline-block text-sm font-semibold text-naranja-700 hover:underline">Elegir {p.name} por {meses} {meses === 1 ? 'mes' : 'meses'}</Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-pizarra">Mismo precio mensual, sin descuentos ni recargos por plazo. Puedes cambiar el plazo después; aplica desde tu próxima cuota.</p>
    </div>
  );
}
