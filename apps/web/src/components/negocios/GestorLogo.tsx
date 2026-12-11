'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';
import { api } from '@/lib/api-client';
import { FormAlert } from '@/components/forms/Field';

interface EstadoLogo { logoUrl: string | null; enabled: boolean; planName: string }

/** El dueño sube su logo. Solo se muestra en la ficha si el plan lo incluye (Premium). */
export function GestorLogo({ businessId, nombre }: { businessId: string; nombre: string }) {
  const tr = useTr();
  const base = `/me/businesses/${businessId}/logo`;
  const [estado, setEstado] = useState<EstadoLogo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const cargar = useCallback(() => api<EstadoLogo>(base).then(setEstado).catch((e: Error) => setError(e.message)), [base]);
  useEffect(() => { void cargar(); }, [cargar]);

  const accion = async (fn: () => Promise<EstadoLogo>) => {
    setError(null);
    setOcupado(true);
    try {
      setEstado(await fn());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
      if (input.current) input.current.value = '';
    }
  };

  const subir = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    const form = new FormData();
    form.append('logo', f);
    void accion(() => api<EstadoLogo>(base, { method: 'PUT', form }));
  };

  if (!estado) return null;
  return (
    <section className="card p-6" aria-labelledby={`logo-${businessId}`} data-testid="gestor-logo">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-selva-900/10">
            {estado.logoUrl ? (
              <img src={estado.logoUrl} alt={`Logo de ${nombre}`} className="h-full w-full object-contain p-1" />
            ) : (
              <ImagePlus className="h-7 w-7 text-pizarra" aria-hidden />
            )}
          </span>
          <div>
            <h2 id={`logo-${businessId}`} className="flex items-center gap-2 text-lg font-semibold text-selva-900">
              {tr('Logo de tu negocio', 'Your business logo')}
              <span className="rounded-full bg-naranja-100 px-2 py-0.5 text-xs font-semibold text-naranja-800">Premium</span>
            </h2>
            {estado.enabled ? (
              <p className="mt-1 text-sm text-pizarra">{tr('Se muestra junto al nombre en tu ficha y en tu tarjeta del directorio. JPG, PNG o WebP de hasta 2 MB; mejor cuadrado y con fondo transparente. ¿No tienes logo? Tu asesor te lo diseña.', 'Shown next to your name on your page and directory card. JPG, PNG or WebP up to 2 MB; square with a transparent background works best. No logo yet? Your advisor designs one for you.')}</p>
            ) : (
              <p className="mt-1 text-sm text-pizarra">
                {tr(`Tu plan ${estado.planName} no muestra logo. Con Premium tu logo aparece en la ficha y en la tarjeta, y si no tienes uno te lo diseñamos.`, `Your ${estado.planName} plan doesn’t show a logo. With Premium your logo appears on your page and card, and we design one if you don’t have it.`)}{' '}
                <Link href="/para-negocios#planes" className="font-semibold text-naranja-700 hover:underline">{tr('Ver planes', 'See plans')}</Link>
              </p>
            )}
          </div>
        </div>
        {estado.enabled && (
          <div className="flex flex-wrap gap-2">
            <label className={`btn-primary ${ocupado ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
              {ocupado ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
              {estado.logoUrl ? tr('Cambiar logo', 'Change logo') : tr('Subir logo', 'Upload logo')}
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={ocupado} onChange={(e) => subir(e.target.files)} data-testid="subir-logo" />
            </label>
            {estado.logoUrl && (
              <button type="button" className="btn-ghost" disabled={ocupado} onClick={() => void accion(() => api<EstadoLogo>(base, { method: 'DELETE' }))}>
                <Trash2 className="h-4 w-4" aria-hidden />{tr('Quitar', 'Remove')}
              </button>
            )}
          </div>
        )}
      </div>
      {estado.enabled && estado.logoUrl && <p className="mt-3 flex items-center gap-1.5 text-sm text-selva-700"><BadgeCheck className="h-4 w-4" aria-hidden />{tr('Tu logo ya se ve en el directorio.', 'Your logo is now visible in the directory.')}</p>}
      {error && <div className="mt-3"><FormAlert>{error}</FormAlert></div>}
    </section>
  );
}
