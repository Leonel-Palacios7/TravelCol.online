'use client';

import { useT } from '@/components/preferencias/Preferencias';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { api } from '@/lib/api-client';
import { SugerenciasDescuento } from '@/components/favoritos/SugerenciasDescuento';

export function FavoriteButton({
  serviceId,
  initial,
  loggedIn,
  municipio,
}: {
  serviceId: string;
  initial: boolean;
  loggedIn: boolean;
  municipio?: { slug: string; name: string };
}) {
  const [sugerir, setSugerir] = useState(false);
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const t = useT();
  return (
    <>
      <button
        type="button"
        aria-pressed={fav}
        disabled={busy}
        onClick={async () => {
          if (!loggedIn) return router.push('/ingresar');
          setBusy(true);
          try {
            await api(`/users/me/favorites/${serviceId}`, { method: fav ? 'DELETE' : 'PUT' });
            setFav(!fav);
            if (!fav && municipio) setSugerir(true);
          } finally {
            setBusy(false);
          }
        }}
        className="btn-ghost"
      >
        <Heart className={`h-4 w-4 ${fav ? 'fill-coral-600 text-coral-600' : ''}`} aria-hidden />
        {fav ? t('Guardado') : t('Guardar')}
      </button>
      {sugerir && municipio && (
        <SugerenciasDescuento
          municipio={municipio}
          excluirId={serviceId}
          onClose={() => setSugerir(false)}
        />
      )}
    </>
  );
}
