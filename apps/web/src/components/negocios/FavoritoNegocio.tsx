'use client';

import { useT } from '@/components/preferencias/Preferencias';

import { useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { SugerenciasDescuento } from '@/components/favoritos/SugerenciasDescuento';

/**
 * Favoritos de negocios compartidos por todos los corazones de la página: se piden una sola vez.
 * null = aún no se sabe; "anonimo" = sin sesión.
 */
type Estado = Set<string> | 'anonimo' | null;
let estado: Estado = null;
let pedido: Promise<void> | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

function cargar() {
  pedido ??= api<{ authenticated: boolean; ids: string[] }>('/business-favorites/state')
    .then((r) => {
      estado = r.authenticated ? new Set(r.ids) : 'anonimo';
    })
    .catch(() => {
      estado = 'anonimo';
    })
    .finally(avisar);
}

function suscribir(cb: () => void) {
  // Página nueva tras iniciar sesión (navegación del cliente): vuelve a consultar.
  if (!oyentes.size && estado === 'anonimo') pedido = null;
  oyentes.add(cb);
  cargar();
  return () => {
    oyentes.delete(cb);
  };
}

export function FavoritoNegocio({
  businessId,
  nombre,
  municipio,
  className,
  conTexto = false,
}: {
  businessId: string;
  nombre: string;
  municipio?: { slug: string; name: string };
  className?: string;
  conTexto?: boolean;
}) {
  const [sugerir, setSugerir] = useState(false);
  const actual = useSyncExternalStore(
    suscribir,
    () => estado,
    () => null,
  );
  const [ocupado, setOcupado] = useState(false);
  const t = useT();
  const router = useRouter();
  const ruta = usePathname();
  const fav = actual instanceof Set && actual.has(businessId);

  return (
    <>
      <button
        type="button"
        aria-pressed={fav}
        aria-label={fav ? t('Quitar {nombre} de favoritos', { nombre }) : t('Guardar {nombre} en favoritos', { nombre })}
        title={fav ? t('Quitar de favoritos') : t('Guardar en favoritos')}
        disabled={ocupado || actual === null}
        onClick={async () => {
          if (actual === 'anonimo')
            return router.push(`/ingresar?next=${encodeURIComponent(ruta)}`);
          if (!(actual instanceof Set)) return;
          setOcupado(true);
          try {
            await api(`/me/business-favorites/${businessId}`, { method: fav ? 'DELETE' : 'PUT' });
            const nuevo = new Set(actual);
            if (fav) nuevo.delete(businessId);
            else nuevo.add(businessId);
            estado = nuevo;
            avisar();
            // Al guardar (no al quitar): sugerencias de descuentos del mismo municipio.
            if (!fav && municipio) setSugerir(true);
            router.refresh();
          } catch (e) {
            if (e instanceof ClientApiError && e.status === 401)
              router.push(`/ingresar?next=${encodeURIComponent(ruta)}`);
          } finally {
            setOcupado(false);
          }
        }}
        className={cn(
          conTexto
            ? 'btn-ghost'
            : 'grid h-10 w-10 place-items-center rounded-full bg-white/95 text-selva-900 shadow-md ring-1 ring-selva-900/5 transition hover:scale-110 active:scale-95 disabled:opacity-70',
          className,
        )}
      >
        <Heart
          className={cn('h-5 w-5 transition', fav ? 'scale-110 fill-coral-500 text-coral-500' : '')}
          aria-hidden
        />
        {conTexto && (fav ? t('Guardado') : t('Guardar'))}
      </button>
      {sugerir && municipio && (
        <SugerenciasDescuento municipio={municipio} onClose={() => setSugerir(false)} />
      )}
    </>
  );
}
