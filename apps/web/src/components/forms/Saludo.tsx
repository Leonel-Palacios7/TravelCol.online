'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun, Sunrise } from 'lucide-react';
import { useT } from '@/lib/i18n/cliente';

const sinSuscripcion = () => () => {};
const horaBogota = () => Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Bogota' }).format(new Date()));

/** Saludo según la hora de Colombia (se calcula en el navegador para no romper la caché). */
export function Saludo() {
  const hora = useSyncExternalStore(sinSuscripcion, horaBogota, () => null);
  const t = useT().auth;
  if (hora === null) return null;
  const [Icono, texto] = hora < 12 ? [Sunrise, t.buenosDias] : hora < 19 ? [Sun, t.buenasTardes] : [Moon, t.buenasNoches];
  return (
    <p className="animate-subir hidden items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-selva-900 shadow-sm ring-1 ring-naranja-100 sm:inline-flex">
      <Icono className="h-3.5 w-3.5 text-naranja-600" aria-hidden />
      {texto}
    </p>
  );
}
