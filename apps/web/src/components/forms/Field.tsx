'use client';

import type { ReactNode } from 'react';
import { useT } from '@/components/preferencias/Preferencias';

export function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div>
      <label htmlFor={id} className="label">{t(label)}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-pizarra">{t(hint)}</p>}
      {error && <p id={`${id}-error`} role="alert" className="field-error">{t(error)}</p>}
    </div>
  );
}

export function FormAlert({ kind = 'error', children }: { kind?: 'error' | 'success'; children: ReactNode }) {
  const t = useT();
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${kind === 'error' ? 'bg-red-50 text-coral-600' : 'bg-selva-100 text-selva-800'}`}>
      {typeof children === 'string' ? t(children) : children}
    </div>
  );
}
