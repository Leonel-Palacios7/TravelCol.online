'use client';

import { useCallback, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { api } from '@/lib/api-client';
import { ModalOfertasCercanas, type Municipio } from '@/components/ofertas/ModalOfertasCercanas';

export function FavoriteButton({
  serviceId,
  initial,
  loggedIn,
  municipio,
  slug,
}: {
  serviceId: string;
  initial: boolean;
  loggedIn: boolean;
  municipio?: Municipio;
  slug?: string;
}) {
  const [fav, setFav] = useState(initial);
  const tr = useTr();
  const [sugerir, setSugerir] = useState(false);
  const cerrar = useCallback(() => setSugerir(false), []);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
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
        {fav ? tr("Guardado", "Saved") : tr("Guardar", "Save")}
      </button>
      {municipio && (
        <ModalOfertasCercanas
          municipio={municipio}
          excluir={slug}
          abierto={sugerir}
          onClose={cerrar}
        />
      )}
    </>
  );
}
