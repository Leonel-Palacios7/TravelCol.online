'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Download, Feather, Share, SquarePlus, X, Zap, Smartphone } from 'lucide-react';
import { useT } from '@/components/preferencias/Preferencias';

/** Evento de Chrome, Edge y Samsung Internet que permite mostrar el diálogo de instalación propio. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const CLAVE = 'tc_instalar_descartado';
const ESPERA_MS = 25_000;
const SILENCIO_DIAS = 14;
/** Para abrir la ventana desde cualquier botón: window.dispatchEvent(new Event(EVENTO_INSTALAR)). */
export const EVENTO_INSTALAR = 'tc:instalar';

const sinSuscripcion = () => () => {};
const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const descartadaHace = () => {
  try {
    const v = Number(localStorage.getItem(CLAVE));
    return v ? (Date.now() - v) / 86_400_000 : Infinity;
  } catch {
    return Infinity;
  }
};

/**
 * Ventana modal que invita a instalar TravelCol.online en la pantalla de inicio (web instalable,
 * no una app de tienda). Aparece sola una vez tras un rato de navegación, respeta "Ahora no"
 * durante 14 días y nunca se muestra si la página ya está instalada.
 */
export function InstalarApp() {
  const t = useT();
  const dialogo = useRef<HTMLDialogElement>(null);
  const evento = useRef<BeforeInstallPromptEvent | null>(null);
  const [modo, setModo] = useState<'nativo' | 'ios' | 'manual'>('manual');
  const [instalando, setInstalando] = useState(false);

  useEffect(() => {
    if (instalada()) return;
    const abrir = (forzar: boolean) => {
      if (instalada() || dialogo.current?.open) return;
      if (!forzar && descartadaHace() < SILENCIO_DIAS) return;
      const m = evento.current ? 'nativo' : esIOS() ? 'ios' : 'manual';
      // Solo aparece sola si el navegador permite instalar (o en iPhone, con instrucciones).
      if (!forzar && m === 'manual') return;
      setModo(m);
      dialogo.current?.showModal();
    };
    const alEvento = (e: Event) => {
      e.preventDefault();
      evento.current = e as BeforeInstallPromptEvent;
    };
    const alInstalar = () => {
      evento.current = null;
      dialogo.current?.close();
    };
    const manual = () => abrir(true);
    window.addEventListener('beforeinstallprompt', alEvento);
    window.addEventListener('appinstalled', alInstalar);
    window.addEventListener(EVENTO_INSTALAR, manual);
    const reloj = window.setTimeout(() => abrir(false), ESPERA_MS);
    return () => {
      window.removeEventListener('beforeinstallprompt', alEvento);
      window.removeEventListener('appinstalled', alInstalar);
      window.removeEventListener(EVENTO_INSTALAR, manual);
      window.clearTimeout(reloj);
    };
  }, []);

  const ahoraNo = () => {
    try {
      localStorage.setItem(CLAVE, String(Date.now()));
    } catch {}
    dialogo.current?.close();
  };

  const instalar = async () => {
    const e = evento.current;
    if (!e) return;
    setInstalando(true);
    try {
      await e.prompt();
      const { outcome } = await e.userChoice;
      evento.current = null;
      if (outcome === 'accepted') dialogo.current?.close();
      else ahoraNo();
    } finally {
      setInstalando(false);
    }
  };

  const VENTAJAS = [
    { Icon: Smartphone, texto: t('Entra con un toque desde tu pantalla de inicio') },
    { Icon: Zap, texto: t('Carga más rápido y se abre en su propia ventana') },
    { Icon: Feather, texto: t('Sin pasar por la tienda de apps y sin ocupar espacio') },
  ];

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="instalar-titulo"
      aria-describedby="instalar-texto"
      onCancel={ahoraNo}
      onClick={(e) => e.target === e.currentTarget && ahoraNo()}
      className="instalar-dialogo m-auto w-[min(92vw,26rem)] overflow-hidden rounded-3xl bg-white p-0 text-tinta shadow-2xl backdrop:bg-tinta/55 backdrop:backdrop-blur-sm"
    >
      <div className="relative bg-gradient-to-br from-naranja-100 via-crema to-selva-50 px-6 pt-6 pb-5">
        <button type="button" onClick={ahoraNo} aria-label={t('Cerrar')} className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full text-selva-900 hover:bg-white/70">
          <X className="h-5 w-5" aria-hidden />
        </button>
        <div className="flex items-center gap-4">
          <img src="/icon" alt="" width={64} height={64} className="h-16 w-16 rounded-2xl shadow-suave" />
          <div>
            <p className="script text-2xl leading-none text-naranja-700">TravelCol.online</p>
            <h2 id="instalar-titulo" className="mt-1 text-lg leading-tight font-bold text-selva-900">
              {t('Instálala en tu pantalla de inicio')}
            </h2>
          </div>
        </div>
        <p id="instalar-texto" className="mt-4 text-sm text-selva-900">
          {t('Ábrela como una app desde tu pantalla de inicio: más rápida y a mano cuando la necesites.')}
        </p>
      </div>

      <div className="px-6 py-5">
        <ul className="space-y-2.5">
          {VENTAJAS.map(({ Icon, texto }) => (
            <li key={texto} className="flex items-center gap-3 text-sm text-selva-900">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-naranja-50 text-naranja-700">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              {texto}
            </li>
          ))}
        </ul>

        {modo === 'ios' && (
          <ol className="mt-5 space-y-2 rounded-2xl bg-selva-50 p-4 text-sm text-selva-900">
            <li className="flex items-center gap-2">
              <span className="font-semibold">1.</span> {t('Toca')} <Share className="h-4 w-4 text-anil-600" aria-label={t('Compartir')} /> {t('en la barra de Safari')}
            </li>
            <li className="flex items-center gap-2">
              <span className="font-semibold">2.</span> {t('Elige')} <SquarePlus className="h-4 w-4" aria-hidden /> <strong>{t('Agregar a inicio')}</strong>
            </li>
          </ol>
        )}
        {modo === 'manual' && (
          <p className="mt-5 rounded-2xl bg-selva-50 p-4 text-sm text-selva-900">
            {t('Abre el menú de tu navegador y elige «Instalar aplicación» o «Agregar a pantalla de inicio».')}
          </p>
        )}

        <p className="mt-4 text-xs text-pizarra">{t('No es una app de tienda: es la misma página web, instalada en tu dispositivo.')}</p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={ahoraNo} className="btn-ghost">
            {t('Ahora no')}
          </button>
          {modo === 'nativo' ? (
            <button type="button" onClick={instalar} disabled={instalando} className="btn-primary">
              <Download className="h-4 w-4" aria-hidden />
              {t('Instalar')}
            </button>
          ) : (
            <button type="button" onClick={() => dialogo.current?.close()} className="btn-primary">
              {t('Entendido')}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Enlace para abrir la ventana a demanda (pie de página). */
export function BotonInstalar({ className }: { className?: string }) {
  const t = useT();
  const visible = useSyncExternalStore(sinSuscripcion, () => !instalada(), () => false);
  if (!visible) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(EVENTO_INSTALAR))} className={className}>
      <Download className="h-4 w-4" aria-hidden />
      {t('Instalar en mi dispositivo')}
    </button>
  );
}
