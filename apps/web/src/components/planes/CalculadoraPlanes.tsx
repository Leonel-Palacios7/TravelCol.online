'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CalendarRange, Gift } from 'lucide-react';
import { bonoPrepago, BILLING_MONTH_OPTIONS, MAX_BILLING_MONTHS, mesesTexto, WELCOME_BONUS_MONTHS } from '@travelcol/contracts';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useIdioma, useT } from '@/components/preferencias/Preferencias';

interface Plan { slug: string; name: string; priceCop: number }

/** Elige por cuántos meses pagar cada plan (1, 6, 12, 24, 36, 48 u otra cantidad) y ve el total. */
export function CalculadoraPlanes({ plans }: { plans: Plan[] }) {
  const [meses, setMeses] = useState(12);
  const [otro, setOtro] = useState('');
  const t = useT();
  const en = useIdioma() === 'en';
  const mt = (n: number) => (en ? `${n} ${n === 1 ? 'month' : 'months'}` : mesesTexto(n));
  const elegir = (n: number) => { setMeses(n); setOtro(''); };
  return (
    <div className="reveal mx-auto mt-12 max-w-4xl rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 sm:p-8">
      <h3 className="flex items-center gap-2 text-xl font-bold text-selva-900">
        <CalendarRange className="h-5 w-5 text-naranja-600" aria-hidden />{t('Elige por cuántos meses pagar')}
      </h3>
      <p className="mt-1 text-sm text-pizarra">{t('Paga mes a mes o por varios meses de una vez, con el mismo precio mensual. Por cada 12 meses prepagados te regalamos 3. Sin permanencia en ningún caso.')}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label={t('Meses por cuota')}>
        {BILLING_MONTH_OPTIONS.map((n) => (
          <button key={n} type="button" onClick={() => elegir(n)} aria-pressed={meses === n && !otro} className={cn('chip', meses === n && !otro && 'chip-activo')}>
            {mt(n)}
          </button>
        ))}
        <label className="inline-flex items-center gap-2 text-sm text-pizarra">
          {t('Otra cantidad')}
          <input
            type="number"
            min={1}
            max={MAX_BILLING_MONTHS}
            inputMode="numeric"
            value={otro}
            placeholder={t('Ej. 9')}
            onChange={(ev) => {
              setOtro(ev.target.value);
              const n = Math.trunc(Number(ev.target.value));
              if (n >= 1 && n <= MAX_BILLING_MONTHS) setMeses(n);
            }}
            className="input w-24"
            aria-label={t('Otra cantidad de meses (1 a {max})', { max: MAX_BILLING_MONTHS })}
          />
        </label>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3" aria-live="polite">
        {plans.map((p) => (
          <li key={p.slug} className={cn('flex flex-col rounded-2xl p-4 ring-1', p.slug === 'premium' ? 'bg-selva-900 text-white ring-miel-400' : 'bg-crema ring-selva-900/10')}>
            <p className="font-semibold">{t(p.name)}</p>
            <p className={cn('mt-1 text-2xl font-bold', p.slug === 'premium' ? 'text-miel-300' : 'text-selva-900')}>{formatCOP(p.priceCop * meses)}</p>
            <p className={cn('text-xs', p.slug === 'premium' ? 'text-white/75' : 'text-pizarra')}>{t('por {m} · {p} al mes', { m: mt(meses), p: formatCOP(p.priceCop) })}</p>
            {bonoPrepago(meses) > 0 && <p className={cn('mt-1 text-xs font-semibold', p.slug === 'premium' ? 'text-miel-300' : 'text-naranja-700')}>{t('+{n} meses de regalo: usas {total}', { n: bonoPrepago(meses), total: mt(meses + bonoPrepago(meses)) })}</p>}
            <Link
              href={`/cuenta/negocios/nuevo?plan=${p.slug}&meses=${meses}`}
              className={cn('mt-3 px-3 py-2 text-sm', p.slug === 'premium' ? 'btn-miel' : 'btn-ghost')}
            >
              {t('Elegir {plan}', { plan: t(p.name) })}<span className="sr-only"> {t('por {m}', { m: mt(meses) })}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 flex items-start gap-2 rounded-xl bg-miel-100 px-4 py-3 text-sm text-tinta">
        <Gift className="mt-0.5 h-4 w-4 shrink-0 text-naranja-700" aria-hidden />
        <span><strong>{t('Regalo de bienvenida:')}</strong> {t('si es tu primer negocio en TravelCol, te obsequiamos {m} adicional en tu primera cuota, con cualquier plan.', { m: mt(WELCOME_BONUS_MONTHS) })}</span>
      </p>
    </div>
  );
}
