import type { Metadata } from 'next';
import { getTr } from '@/lib/i18n/server';
import { PasarelaSimulada } from '@/components/pagos/PasarelaSimulada';
import { formatCOP } from '@/lib/format';

export const metadata: Metadata = { title: 'Pasarela de pago de PRUEBA', robots: { index: false, follow: false } };

/**
 * Pasarela Wompi simulada (solo desarrollo, WOMPI_SIMULATOR=true sin llaves). Recibe los mismos
 * parámetros firmados que el Web Checkout real; la API valida la firma y responde 404 si el
 * simulador no está activo, así que en producción esta página no puede aprobar nada.
 */
export default async function PagoSimuladoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const tr = await getTr();
  const uno = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const datos = {
    publicKey: uno('public-key'),
    reference: uno('reference'),
    amountInCents: Number(uno('amount-in-cents')) || 0,
    currency: uno('currency'),
    signature: uno('signature:integrity'),
    redirectUrl: uno('redirect-url'),
  };
  const valido = datos.publicKey && datos.reference && datos.amountInCents > 0 && datos.signature && datos.redirectUrl;
  return (
    <div className="container-tc max-w-xl py-10">
      <div className="rounded-xl2 border-2 border-dashed border-coral-500 bg-coral-500/10 p-4 text-sm text-selva-900" role="note">
        <strong>{tr('Pasarela de PRUEBA.', 'TEST gateway.')}</strong> {tr('Imita a Wompi para probar en tu computador: no se cobra dinero real y no sirve en producción.', 'It mimics Wompi for testing on your computer: no real money is charged and it does not work in production.')}
      </div>
      {valido ? (
        <div className="card mt-6 p-6">
          <p className="text-sm text-pizarra">Referencia <span className="font-mono text-selva-900">{datos.reference}</span></p>
          <p className="mt-1 text-3xl font-bold text-selva-900">{formatCOP(Math.round(datos.amountInCents / 100))}</p>
          <PasarelaSimulada datos={datos} />
        </div>
      ) : (
        <p className="card mt-6 p-6 text-pizarra">{tr("Faltan los datos del pago. Vuelve a tu reserva y pulsa de nuevo &quot;Pagar con Wompi&quot;.", "Payment details are missing. Go back to your booking and press &quot;Pay with Wompi&quot; again.")}</p>
      )}
    </div>
  );
}
