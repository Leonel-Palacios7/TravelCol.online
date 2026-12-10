'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/cliente';
import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api } from '@/lib/api-client';

type Estado = 'procesando' | 'aprobado' | 'pendiente' | 'fallido' | 'cancelado';

export function RetornoPaypal({ tipo, orderId, reservaId, cancelado }: { tipo: 'experiencia' | 'hospedaje'; orderId: string | null; reservaId: string | null; cancelado: boolean }) {
  const [estado, setEstado] = useState<Estado>(cancelado || !orderId ? 'cancelado' : 'procesando');
  const [mensaje, setMensaje] = useState<string | null>(null);
  const tr = useTr();

  useEffect(() => {
    if (cancelado || !orderId) return;
    let vivo = true;
    api<{ status: string }>('/payments/paypal/capture', { body: { orderId } })
      .then((r) => { if (vivo) setEstado(r.status === 'APPROVED' ? 'aprobado' : r.status === 'PENDING' ? 'pendiente' : 'fallido'); })
      .catch((e: Error) => { if (vivo) { setEstado('fallido'); setMensaje(e.message); } });
    return () => { vivo = false; };
  }, [orderId, cancelado]);

  const detalle = tipo === 'hospedaje' ? '/cuenta/hospedajes' : reservaId ? `/cuenta/reservas/${reservaId}` : '/cuenta/reservas';
  const reintentar = tipo === 'hospedaje' ? '/cuenta/hospedajes' : reservaId ? `/reservas/${reservaId}/pago` : '/cuenta/reservas';

  return (
    <div className="card mx-auto max-w-xl p-8 text-center" aria-live="polite" data-testid="retorno-paypal">
      {estado === 'procesando' && (<>
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-naranja-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">{tr("Confirmando tu pago con PayPal…", "Confirming your PayPal payment…")}</h1>
        <p className="mt-2 text-pizarra">{tr("No cierres esta página. Estamos verificando el pago directamente con PayPal.", "Don’t close this page. We are verifying the payment directly with PayPal.")}</p>
      </>)}
      {estado === 'aprobado' && (<>
        <CheckCircle2 className="mx-auto h-14 w-14 text-selva-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">{tr("¡Pago aprobado y reserva confirmada!", "Payment approved and booking confirmed!")}</h1>
        <p className="mt-2 text-pizarra">{tr("Te enviamos un correo con todos los detalles de tu compra.", "We sent you an email with all the details of your purchase.")}</p>
        <Link href={detalle} className="btn-primary mt-6">{tr("Ver mi reserva", "See my booking")}</Link>
      </>)}
      {estado === 'pendiente' && (<>
        <Loader2 className="mx-auto h-12 w-12 text-miel-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">{tr("PayPal está revisando tu pago", "PayPal is reviewing your payment")}</h1>
        <p className="mt-2 text-pizarra">{tr("Cuando PayPal lo apruebe confirmaremos tu reserva y te escribiremos por correo.", "When PayPal approves it we will confirm your booking and email you.")}</p>
        <Link href={detalle} className="btn-ghost mt-6">{tr("Ir a mis reservas", "Go to my bookings")}</Link>
      </>)}
      {(estado === 'fallido' || estado === 'cancelado') && (<>
        <XCircle className="mx-auto h-14 w-14 text-coral-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">{estado === 'cancelado' ? tr('Cancelaste el pago en PayPal', 'You cancelled the payment in PayPal') : tr('No pudimos confirmar el pago', 'We couldn’t confirm the payment')}</h1>
        <p className="mt-2 text-pizarra">{mensaje ?? tr('No se hizo ningún cobro confirmado. Puedes intentarlo de nuevo mientras tu reserva siga apartada.', 'No confirmed charge was made. You can try again while your booking is still held.')}</p>
        <Link href={reintentar} className="btn-primary mt-6">{tr("Intentar de nuevo", "Try again")}</Link>
      </>)}
    </div>
  );
}
