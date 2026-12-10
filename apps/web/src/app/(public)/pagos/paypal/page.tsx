import type { Metadata } from 'next';
import { requireSession } from '@/lib/session';
import { RetornoPaypal } from '@/components/payment/RetornoPaypal';

export const metadata: Metadata = { title: 'Confirmando tu pago con PayPal', robots: { index: false } };

/**
 * PayPal devuelve aquí al viajero con ?token=<orden>. La página solo pide al servidor que capture
 * esa orden: el servidor consulta a PayPal y valida importe, moneda y referencia antes de confirmar.
 */
export default async function PaypalRetornoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  await requireSession('/cuenta/reservas');
  const tipo = sp.tipo === 'hospedaje' ? 'hospedaje' : 'experiencia';
  const token = sp.token && /^[A-Z0-9]{5,40}$/.test(sp.token) ? sp.token : null;
  const reserva = sp.reserva && /^[0-9a-f-]{36}$/i.test(sp.reserva) ? sp.reserva : null;
  return (
    <div className="container-tc py-16">
      <RetornoPaypal tipo={tipo} orderId={token} reservaId={reserva} cancelado={sp.cancelado === '1'} />
    </div>
  );
}
