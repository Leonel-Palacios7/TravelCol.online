'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';

type Props = React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement>; medidor?: boolean };

/** Puntaje 0–4 sencillo (longitud y variedad); la regla real la valida el servidor. */
function fuerza(v: string) {
  let p = 0;
  if (v.length >= 10) p++;
  if (v.length >= 14) p++;
  if (/[a-z]/i.test(v) && /\d/.test(v)) p++;
  if (/[^a-z0-9]/i.test(v) || (/[a-z]/.test(v) && /[A-Z]/.test(v))) p++;
  return v ? Math.max(1, p) : 0;
}
const NIVELES = ['', 'Débil', 'Aceptable', 'Buena', 'Excelente'];
const COLORES = ['', 'bg-coral-500', 'bg-miel-500', 'bg-naranja-500', 'bg-selva-600'];

/** Contraseña con botón para mostrar/ocultar, aviso de Bloq Mayús y medidor de fortaleza opcional. */
export function PasswordInput({ className, medidor = false, onChange, onKeyUp, ref, ...props }: Props) {
  const [ver, setVer] = useState(false);
  const [mayus, setMayus] = useState(false);
  const [valor, setValor] = useState('');
  const nivel = fuerza(valor);
  return (
    <div>
      <div className="relative">
        <input
          {...props}
          ref={ref}
          type={ver ? 'text' : 'password'}
          className={cn('input pr-12', className)}
          onChange={(e) => {
            setValor(e.target.value);
            onChange?.(e);
          }}
          onKeyUp={(e) => {
            setMayus(e.getModifierState?.('CapsLock') ?? false);
            onKeyUp?.(e);
          }}
        />
        <button
          type="button"
          onClick={() => setVer((v) => !v)}
          className="absolute inset-y-0 right-1.5 my-auto grid h-9 w-9 place-items-center rounded-full text-pizarra transition hover:bg-naranja-50 hover:text-naranja-700"
          aria-label={ver ? 'Ocultar lo escrito' : 'Mostrar lo escrito'}
          aria-pressed={ver}
        >
          {ver ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      {mayus && <p className="mt-1 text-xs font-medium text-tierra-600" role="status">Bloq Mayús está activado.</p>}
      {medidor && valor && (
        <div className="mt-2" aria-live="polite">
          <div className="flex gap-1" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i <= nivel ? COLORES[nivel] : 'bg-selva-900/10')} />
            ))}
          </div>
          <p className="mt-1 text-xs text-pizarra">Seguridad: <strong>{NIVELES[nivel]}</strong></p>
        </div>
      )}
    </div>
  );
}
