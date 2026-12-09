import type { Metadata } from 'next';
import { PasarelaPrueba } from '@/components/payment/PasarelaPrueba';

export const metadata: Metadata = { title: 'Pago de prueba', robots: { index: false, follow: false } };

/** SOLO DESARROLLO: pasarela de prueba que reemplaza a Wompi cuando el simulador está activo. */
export default async function PagoPruebaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  return (
    <section className="container-tc py-12">
      <PasarelaPrueba
        reference={one('reference')}
        amountInCents={Number(one('amount-in-cents')) || 0}
        redirectUrl={one('redirect-url')}
        email={one('customer-data:email')}
      />
    </section>
  );
}
