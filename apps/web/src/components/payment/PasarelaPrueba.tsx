'use client';
import { useT } from '@/components/preferencias/Preferencias';

import { useState } from 'react';
import { CreditCard, FlaskConical, Landmark, Loader2, Smartphone } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { FormAlert } from '@/components/forms/Field';

type Metodo = 'CARD' | 'NEQUI' | 'PSE';
type Estado = 'APPROVED' | 'DECLINED' | 'ERROR';

/** Reglas de Wompi Sandbox: estas tarjetas y números dan aprobado o rechazado; cualquier otro, error. */
const TARJETA_OK = '4242424242424242';
const TARJETA_NO = '4111111111111111';
const NEQUI_OK = '3991111111';
const NEQUI_NO = '3992222222';

const pesos = (cents: number) => `$${Math.round(cents / 100).toLocaleString('es-CO')}`;

/** La redirección solo puede volver a este mismo sitio (nunca a otro dominio). */
function volverA(url: string, txId: string): string | null {
  try {
    const u = new URL(url, window.location.origin);
    if (u.origin !== window.location.origin) return null;
    u.searchParams.set('id', txId);
    u.searchParams.set('env', 'test');
    return u.pathname + u.search;
  } catch {
    return null;
  }
}

/**
 * Pasarela de PRUEBA (solo desarrollo). Los datos de tarjeta no salen del navegador: aquí solo se
 * decide el resultado con las reglas de Wompi Sandbox y la API lo aplica por el camino del webhook.
 */
export function PasarelaPrueba({ reference, amountInCents, redirectUrl, email }: { reference: string; amountInCents: number; redirectUrl: string; email: string }) {
  const t = useT();
  const [metodo, setMetodo] = useState<Metodo>('CARD');
  const [tarjeta, setTarjeta] = useState('4242 4242 4242 4242');
  const [vence, setVence] = useState('12/29');
  const [cvc, setCvc] = useState('123');
  const [nombre, setNombre] = useState('Prueba TravelCol');
  const [nequi, setNequi] = useState(NEQUI_OK);
  const [banco, setBanco] = useState<'1' | '2'>('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!reference || !amountInCents) {
    return <FormAlert>{t('Falta la información del pago. Vuelve a tu reserva e inténtalo de nuevo.')}</FormAlert>;
  }

  function resultado(): Estado {
    if (metodo === 'CARD') {
      const n = tarjeta.replace(/\D/g, '');
      const [mm, aa] = vence.split('/').map(Number);
      const vigente = !!mm && !!aa && mm >= 1 && mm <= 12 && new Date(2000 + aa, mm, 0) >= new Date();
      if (!vigente || !/^\d{3}$/.test(cvc)) return 'ERROR';
      return n === TARJETA_OK ? 'APPROVED' : n === TARJETA_NO ? 'DECLINED' : 'ERROR';
    }
    if (metodo === 'NEQUI') return nequi === NEQUI_OK ? 'APPROVED' : nequi === NEQUI_NO ? 'DECLINED' : 'ERROR';
    return banco === '1' ? 'APPROVED' : 'DECLINED';
  }

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ transactionId: string }>('/dev/pago-prueba', { body: { reference, status: resultado(), method: metodo } });
      const destino = volverA(redirectUrl, r.transactionId);
      if (!destino) {
        setError(t('Pago procesado, pero la dirección de regreso no es válida.'));
        setBusy(false);
        return;
      }
      window.location.assign(destino);
    } catch (ex) {
      setError(ex instanceof ClientApiError ? ex.message : 'No pudimos procesar el pago de prueba');
      setBusy(false);
    }
  }

  const tab = (m: Metodo, label: string, Icon: typeof CreditCard) => (
    <button
      type="button"
      onClick={() => setMetodo(m)}
      aria-pressed={metodo === m}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition ${metodo === m ? 'bg-selva-900 text-white ring-selva-900' : 'bg-white text-selva-900 ring-selva-900/15 hover:bg-crema'}`}
    >
      <Icon className="h-4 w-4" aria-hidden />{label}
    </button>
  );

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-start gap-3 rounded-2xl bg-naranja-50 p-4 text-sm text-selva-900 ring-1 ring-naranja-200">
        <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-naranja-700" aria-hidden />
        <p><strong>Modo prueba.</strong> {t('Esta pasarela simula Wompi Sandbox: no se cobra dinero real. Funciona solo en desarrollo.')}</p>
      </div>
      <form onSubmit={pagar} className="card grid gap-4 p-6" aria-label={t('Pago de prueba')}>
        <div>
          <p className="text-sm text-pizarra">Referencia <span className="font-mono">{reference}</span>{email && <> · {email}</>}</p>
          <p className="mt-1 text-3xl font-bold text-selva-900">{pesos(amountInCents)} <span className="text-base font-medium text-pizarra">COP</span></p>
        </div>
        <div className="flex gap-2" role="group" aria-label={t('Medio de pago')}>
          {tab('CARD', 'Tarjeta', CreditCard)}
          {tab('NEQUI', 'Nequi', Smartphone)}
          {tab('PSE', 'PSE', Landmark)}
        </div>

        {metodo === 'CARD' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label htmlFor="pp-tarjeta" className="label">{t('Número de tarjeta')}</label>
              <input id="pp-tarjeta" className="input font-mono" inputMode="numeric" autoComplete="off" value={tarjeta} onChange={(e) => setTarjeta(e.target.value)} />
            </div>
            <div>
              <label htmlFor="pp-vence" className="label">Vence (MM/AA)</label>
              <input id="pp-vence" className="input font-mono" autoComplete="off" value={vence} onChange={(e) => setVence(e.target.value)} />
            </div>
            <div>
              <label htmlFor="pp-cvc" className="label">CVC</label>
              <input id="pp-cvc" className="input font-mono" inputMode="numeric" autoComplete="off" value={cvc} onChange={(e) => setCvc(e.target.value)} />
            </div>
            <div className="col-span-2">
              <label htmlFor="pp-nombre" className="label">{t('Nombre en la tarjeta')}</label>
              <input id="pp-nombre" className="input" autoComplete="off" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <p className="col-span-2 text-xs text-pizarra">
              Aprobada: <button type="button" className="font-mono underline" onClick={() => setTarjeta('4242 4242 4242 4242')}>4242 4242 4242 4242</button>
              {' · '}Rechazada: <button type="button" className="font-mono underline" onClick={() => setTarjeta('4111 1111 1111 1111')}>4111 1111 1111 1111</button>
              {' · '}otra tarjeta: error.
            </p>
          </div>
        )}
        {metodo === 'NEQUI' && (
          <div>
            <label htmlFor="pp-nequi" className="label">Celular Nequi</label>
            <input id="pp-nequi" className="input font-mono" inputMode="numeric" value={nequi} onChange={(e) => setNequi(e.target.value.replace(/\D/g, ''))} />
            <p className="mt-1 text-xs text-pizarra">{NEQUI_OK} aprueba · {NEQUI_NO} {t('rechaza · otro número: error.')}</p>
          </div>
        )}
        {metodo === 'PSE' && (
          <div>
            <label htmlFor="pp-banco" className="label">Banco</label>
            <select id="pp-banco" className="input" value={banco} onChange={(e) => setBanco(e.target.value as '1' | '2')}>
              <option value="1">{t('Banco que aprueba')}</option>
              <option value="2">{t('Banco que rechaza')}</option>
            </select>
          </div>
        )}

        {error && <FormAlert>{error}</FormAlert>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Pagar {pesos(amountInCents)} (prueba)
        </button>
      </form>
    </div>
  );
}
