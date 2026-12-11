'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { useState } from 'react';
import { Gift } from 'lucide-react';
import { ANNUAL_BONUS_MIN_MONTHS, ANNUAL_BONUS_MONTHS, annualBonusMonths, BILLING_TERMS, MAX_BILLING_MONTHS, WELCOME_BONUS_MONTHS } from '@travelcol/contracts';
import { formatCOP } from '@/lib/format';
import type { PlanRow } from '@/lib/types';

/**
 * Elige por cuántos meses pagar cada vez (1, 6, 12, 24, 36, 48 o la cantidad que quieras) y mira el
 * total de cada plan. Sin descuento por pagar más meses: precio mensual × meses.
 */
export function PlazoPlanes({ plans }: { plans: PlanRow[] }) {
  const [meses, setMeses] = useState(1);
  const tr = useTr();
  const valido = Number.isInteger(meses) && meses >= 1 && meses <= MAX_BILLING_MONTHS;
  return (
    <div className="reveal mx-auto mt-8 max-w-4xl rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5" data-testid="plazo-planes">
      <p className="flex items-start gap-2 rounded-xl bg-naranja-100 p-3 text-sm text-tinta">
        <Gift className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
        <span><strong>{tr('¡Bienvenido!', 'Welcome!')}</strong> {tr('Por ser negocio nuevo, la plataforma te regala ', 'As a new business, the platform gives you ')}<strong>{tr(`${WELCOME_BONUS_MONTHS} mes adicional`, `${WELCOME_BONUS_MONTHS} extra month`)}</strong>{tr(' en el plan que escojas, con tu primer pago.', ' on the plan you choose, with your first payment.')}</span>
      </p>
      <p className="mt-2 flex items-start gap-2 rounded-xl bg-selva-50 p-3 text-sm text-tinta" data-testid="bono-anual">
        <Gift className="mt-0.5 h-5 w-5 shrink-0 text-selva-700" aria-hidden />
        <span><strong>{tr('Plan anual:', 'Yearly plan:')}</strong> {tr(`si pagas ${ANNUAL_BONUS_MIN_MONTHS} meses o más, te sumamos `, `if you pay for ${ANNUAL_BONUS_MIN_MONTHS} months or more, we add `)}<strong>{tr(`${ANNUAL_BONUS_MONTHS} mes más`, `${ANNUAL_BONUS_MONTHS} more month`)}</strong>{tr(' en cada pago, en cualquier plan.', ' on every payment, on any plan.')}</span>
      </p>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-selva-900">{tr("¿Por cuántos meses quieres pagar?", "How many months do you want to pay for?")}</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {BILLING_TERMS.map((m) => (
            <button key={m} type="button" onClick={() => setMeses(m)} aria-pressed={meses === m} className={meses === m ? 'chip chip-activo' : 'chip'}>
              {m === 1 ? tr('1 mes', '1 month') : tr(`${m} meses`, `${m} months`)}
            </button>
          ))}
          <label className="flex items-center gap-2 text-sm text-pizarra">
            {tr("o elige:", "or pick:")}
            <input type="number" min={1} max={MAX_BILLING_MONTHS} value={meses} onChange={(e) => setMeses(Number(e.target.value))} className="input w-24" aria-label={tr("Cantidad de meses", "Number of months")} />
          </label>
        </div>
        {!valido && <p className="field-error">{tr(`Elige entre 1 y ${MAX_BILLING_MONTHS} meses.`, `Choose between 1 and ${MAX_BILLING_MONTHS} months.`)}</p>}
      </fieldset>
      {valido && (
        <ul className="mt-5 grid gap-3 sm:grid-cols-3" aria-live="polite">
          {plans.map((p) => (
            <li key={p.id} className="rounded-xl bg-crema p-4 ring-1 ring-selva-900/5">
              <p className="text-sm font-semibold text-selva-900">{p.name}</p>
              <p className="mt-1 text-2xl font-bold text-selva-900">{formatCOP(p.priceCop * meses)}</p>
              <p className="text-xs text-pizarra">{formatCOP(p.priceCop)} × {meses} {tr(meses === 1 ? 'mes' : 'meses', meses === 1 ? 'month' : 'months')} · {tr(`publicado ${meses + WELCOME_BONUS_MONTHS + annualBonusMonths(meses)} meses el primer pago`, `listed ${meses + WELCOME_BONUS_MONTHS + annualBonusMonths(meses)} months with the first payment`)}</p>
              <Link href={`/cuenta/negocios/nuevo?plan=${p.slug}&meses=${meses}`} className="mt-3 inline-block text-sm font-semibold text-naranja-700 hover:underline">{tr(`Elegir ${p.name} por ${meses} ${meses === 1 ? 'mes' : 'meses'}`, `Choose ${p.name} for ${meses} ${meses === 1 ? 'month' : 'months'}`)}</Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-pizarra">{tr("Mismo precio mensual, sin recargos por plazo; desde 12 meses te sumamos un mes de regalo. Puedes cambiar el plazo después; aplica desde tu próxima cuota.", "Same monthly price, no surcharges by term; from 12 months we add a free month. You can change the term later; it applies from your next fee.")}</p>
    </div>
  );
}
