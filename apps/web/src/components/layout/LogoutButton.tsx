'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useT } from '@/components/preferencias/Preferencias';

export function LogoutButton({ light = false }: { light?: boolean }) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await api('/auth/logout', { method: 'POST' });
        } finally {
          // Navegación completa que reemplaza la página actual: se borra la caché del navegador y
          // del enrutador, y la flecha «atrás» ya no muestra pantallas de la sesión cerrada.
          window.location.replace('/ingresar?salio=1');
        }
      }}
      className={`btn ${light ? 'text-white hover:bg-white/10' : 'text-selva-900 hover:bg-selva-50'}`}
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {t('Salir')}
    </button>
  );
}
