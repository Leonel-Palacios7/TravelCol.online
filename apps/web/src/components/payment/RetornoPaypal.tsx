'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api } from '@/lib/api-client';

type Estado = 'procesando' | 'aprobado' | 'pendiente' | 'fallido' | 'cancelado';

export function RetornoPaypal({ tipo, orderId, reservaId, cancelado }: { tipo: 'experiencia' | 'hospedaje'; orderId: string | null; reservaId: string | null; cancelado: boolean }) {
  const [estado, setEstado] = useState<Estado>(cancelado || !orderId ? 'cancelado' : 'procesando');
  const [mensaje, setMensaje] = useState<string | null>(null);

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
        <h1 className="mt-4 text-2xl font-bold text-selva-900">Confirmando tu pago con PayPal…</h1>
        <p className="mt-2 text-pizarra">No cierres esta página. Estamos verificando el pago directamente con PayPal.</p>
      </>)}
      {estado === 'aprobado' && (<>
        <CheckCircle2 className="mx-auto h-14 w-14 text-selva-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">¡Pago aprobado y reserva confirmada!</h1>
        <p className="mt-2 text-pizarra">Te enviamos un correo con todos los detalles de tu compra.</p>
        <Link href={detalle} className="btn-primary mt-6">Ver mi reserva</Link>
      </>)}
      {estado === 'pendiente' && (<>
        <Loader2 className="mx-auto h-12 w-12 text-miel-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">PayPal está revisando tu pago</h1>
        <p className="mt-2 text-pizarra">Cuando PayPal lo apruebe confirmaremos tu reserva y te escribiremos por correo.</p>
        <Link href={detalle} className="btn-ghost mt-6">Ir a mis reservas</Link>
      </>)}
      {(estado === 'fallido' || estado === 'cancelado') && (<>
        <XCircle className="mx-auto h-14 w-14 text-coral-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-selva-900">{estado === 'cancelado' ? 'Cancelaste el pago en PayPal' : 'No pudimos confirmar el pago'}</h1>
        <p className="mt-2 text-pizarra">{mensaje ?? 'No se hizo ningún cobro confirmado. Puedes intentarlo de nuevo mientras tu reserva siga apartada.'}</p>
        <Link href={reintentar} className="btn-primary mt-6">Intentar de nuevo</Link>
      </>)}
    </div>
  );
}
