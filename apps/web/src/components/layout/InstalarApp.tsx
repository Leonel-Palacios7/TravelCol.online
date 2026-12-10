'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Download, Share, SquarePlus, X, Zap } from 'lucide-react';
import { useT } from '@/lib/i18n/cliente';

/** Evento de Chrome/Edge/Android para mostrar el diálogo nativo de instalación. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const CLAVE = 'tc_instalar_cerrado';
const PAUSA_DIAS = 30;
const ESPERA_MS = 15_000;

function enModoApp() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function esIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}
const sinSuscripcion = () => () => {};

function pausado() {
  try {
    const t = Number(localStorage.getItem(CLAVE) ?? 0);
    return Date.now() - t < PAUSA_DIAS * 86_400_000;
  } catch {
    return false;
  }
}

/** Abre la ventana desde cualquier botón: window.dispatchEvent(new Event('tc:instalar')). */
export const ABRIR_INSTALAR = 'tc:instalar';

/**
 * Ventana modal "Instala TravelCol": la página se agrega a la pantalla de inicio y abre como app
 * (PWA, sin tienda). En Chrome, Edge y Android usa el diálogo nativo; en iPhone/iPad explica los
 * dos toques de Safari. Aparece a los 15 s de la primera visita, nunca dentro de la app instalada
 * y, si se cierra, no vuelve en 30 días.
 */
export function InstalarApp() {
  const [abierto, setAbierto] = useState(false);
  const ios = useSyncExternalStore(sinSuscripcion, esIos, () => false);
  const [evento, setEvento] = useState<BeforeInstallPromptEvent | null>(null);
  const [instalada, setInstalada] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const t = useT().instalar;

  useEffect(() => {
    if (enModoApp()) return;
    let temporizador: number | undefined;
    const programar = () => {
      if (pausado() || temporizador) return;
      temporizador = window.setTimeout(() => setAbierto(true), ESPERA_MS);
    };
    const alPedir = (e: Event) => {
      e.preventDefault();
      setEvento(e as BeforeInstallPromptEvent);
      programar();
    };
    const alInstalar = () => {
      setInstalada(true);
      setEvento(null);
    };
    const abrirManual = () => setAbierto(true);
    window.addEventListener('beforeinstallprompt', alPedir);
    window.addEventListener('appinstalled', alInstalar);
    window.addEventListener(ABRIR_INSTALAR, abrirManual);
    if (esIos()) programar();
    return () => {
      window.removeEventListener('beforeinstallprompt', alPedir);
      window.removeEventListener('appinstalled', alInstalar);
      window.removeEventListener(ABRIR_INSTALAR, abrirManual);
      window.clearTimeout(temporizador);
    };
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  const cerrar = () => {
    try {
      localStorage.setItem(CLAVE, String(Date.now()));
    } catch {
      /* sin almacenamiento */
    }
    setAbierto(false);
  };

  const instalar = async () => {
    if (!evento) return;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    setEvento(null);
    if (outcome === 'accepted') setInstalada(true);
    else cerrar();
  };

  return (
    <dialog
      ref={dialogo}
      onClose={() => abierto && cerrar()}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      aria-labelledby="instalar-titulo"
      data-testid="modal-instalar"
      className="dialogo-instalar m-auto w-[min(92vw,26rem)] rounded-3xl bg-white p-0 text-tinta shadow-suave backdrop:bg-selva-950/50 backdrop:backdrop-blur-sm"
    >
      <div className="relative overflow-hidden p-6 sm:p-7">
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-gradient-to-br from-naranja-200 to-miel-300 opacity-70 blur-2xl" />
        <button type="button" onClick={cerrar} className="absolute top-3 right-3 rounded-full p-2 text-pizarra hover:bg-naranja-50 hover:text-selva-900" aria-label={t.cerrar}>
          <X className="h-5 w-5" aria-hidden />
        </button>
        <div className="relative flex items-center gap-4">
          <img src="/apple-icon" alt="" width={64} height={64} className="h-16 w-16 rounded-2xl shadow-tarjeta" />
          <div>
            <p className="eyebrow text-xl leading-none">{t.antetitulo}</p>
            <h2 id="instalar-titulo" className="text-xl font-bold text-selva-900">{t.titulo}</h2>
          </div>
        </div>
        {instalada ? (
          <p className="relative mt-5 text-pizarra" role="status">{t.listo}</p>
        ) : (
          <>
            <p className="relative mt-5 text-pizarra">{t.texto}</p>
            <ul className="relative mt-4 space-y-2 text-sm text-selva-900">
              <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-naranja-600" aria-hidden />{t.ventaja1}</li>
              <li className="flex items-center gap-2"><Download className="h-4 w-4 text-naranja-600" aria-hidden />{t.ventaja2}</li>
            </ul>
            {ios && !evento ? (
              <ol className="relative mt-5 space-y-2 rounded-2xl bg-naranja-50 p-4 text-sm text-selva-900" data-testid="pasos-ios">
                <li className="flex items-center gap-2"><span className="font-semibold">1.</span> {t.iosPaso1a} <Share className="h-4 w-4" aria-hidden /> <strong>{t.iosCompartir}</strong> {t.iosPaso1b}</li>
                <li className="flex items-center gap-2"><span className="font-semibold">2.</span> {t.iosPaso2a} <SquarePlus className="h-4 w-4" aria-hidden /> <strong>{t.iosAgregar}</strong>.</li>
              </ol>
            ) : !evento ? (
              <p className="relative mt-5 rounded-2xl bg-naranja-50 p-4 text-sm text-selva-900" data-testid="pasos-navegador">
                {t.navegadorA} <strong>{t.navegadorInstalar}</strong> {t.navegadorO} <strong>{t.navegadorAgregar}</strong>.
              </p>
            ) : null}
            <div className="relative mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={cerrar} className="btn-ghost">{t.ahoraNo}</button>
              {evento && (
                <button type="button" onClick={() => void instalar()} className="btn-primary" data-testid="instalar-ahora">
                  <Download className="h-4 w-4" aria-hidden />{t.instalar}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

/** Enlace "Instalar TravelCol" (pie de página) que abre la ventana a mano. */
export function BotonInstalar({ className }: { className?: string }) {
  const t = useT().instalar;
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(ABRIR_INSTALAR))} data-testid="abrir-instalar">
      {t.enlace}
    </button>
  );
}
