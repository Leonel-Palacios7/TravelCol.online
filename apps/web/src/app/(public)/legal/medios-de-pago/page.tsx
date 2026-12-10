import type { Metadata } from 'next';
import Link from 'next/link';
import { AvisoSoloEspanol } from '@/components/legal/AvisoSoloEspanol';
import { BadgeCheck, CreditCard, FileCheck2, Landmark, Lock, Receipt, RotateCcw, Scale, ShieldCheck, Smartphone, Undo2, Wallet, Zap } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { abs } from '@/lib/seo';
import { LogosPago, MEDIOS_WOMPI } from '@/components/pagos/LogosPago';

export const metadata: Metadata = {
  title: 'Medios de pago, seguridad y tus derechos',
  description:
    'Paga experiencias y hospedajes en Villeta, Sasaima y La Vega con tarjeta, PSE, Nequi o Daviplata a través de Wompi. Conoce la seguridad del pago, el retracto y la reversión del pago según la ley colombiana.',
  alternates: { canonical: '/legal/medios-de-pago' },
};

const MEDIOS = [
  {
    icon: CreditCard,
    nombre: 'Tarjetas débito y crédito',
    texto: 'Visa y Mastercard nacionales e internacionales, con autenticación 3D Secure cuando tu banco la exige. Con crédito eliges las cuotas que te ofrezca tu banco.',
    marco: 'Reversión del pago (art. 51, Ley 1480 de 2011).',
  },
  {
    icon: Landmark,
    nombre: 'PSE',
    texto: 'Débito directo desde tu cuenta de ahorros o corriente en cualquier banco afiliado a PSE, el botón de pagos en línea de ACH Colombia. Entras a la página de tu banco y apruebas allí.',
    marco: 'Tu banco te autentica; TravelCol nunca ve tu clave.',
  },
  {
    icon: Smartphone,
    nombre: 'Nequi',
    texto: 'Recibes una notificación en la app de Nequi y apruebas el pago con tu clave o biometría. Nequi pertenece al Grupo Bancolombia y es emitido por una entidad vigilada por la Superintendencia Financiera.',
    marco: 'Reclamos sobre la billetera: defensor del consumidor financiero de la entidad.',
  },
  {
    icon: Wallet,
    nombre: 'Daviplata',
    texto: 'Pagas desde tu Daviplata con el código que te llega a la app. Daviplata es el depósito electrónico de Davivienda, entidad vigilada por la Superintendencia Financiera.',
    marco: 'Reclamos sobre la billetera: defensor del consumidor financiero de la entidad.',
  },
];

const SEGURIDAD = [
  { icon: Lock, titulo: 'Pasarela Wompi', texto: 'Los pagos los procesa Wompi S.A.S., pasarela de pagos del Grupo Bancolombia. Los datos de tu tarjeta se escriben en su entorno, no en el nuestro.' },
  { icon: ShieldCheck, titulo: 'No guardamos tu tarjeta', texto: 'TravelCol no almacena números de tarjeta, códigos de seguridad ni claves bancarias. Solo guardamos la referencia y el estado del pago.' },
  { icon: BadgeCheck, titulo: 'Confirmación verificada', texto: 'Tu reserva se confirma cuando Wompi nos avisa por un canal firmado y nosotros consultamos de nuevo la transacción. Un pago a medias nunca confirma una reserva.' },
  { icon: Receipt, titulo: 'Precio final, sin sorpresas', texto: 'El precio que ves incluye impuestos y es exactamente lo que se cobra (art. 26, Ley 1480 de 2011). Si hay oferta, verás el precio antes y después y su fecha de fin.' },
];

const DERECHOS = [
  {
    icon: Undo2,
    titulo: 'Derecho de retracto',
    norma: 'Ley 1480 de 2011, art. 47',
    texto: 'En compras por medios electrónicos puedes retractarte dentro de los 5 días hábiles siguientes, en los términos y con las excepciones de la ley. Si procede, te devolvemos el dinero sin descuentos en máximo 30 días calendario.',
  },
  {
    icon: RotateCcw,
    titulo: 'Reversión del pago',
    norma: 'Ley 1480 de 2011, art. 51 · Decreto 1074 de 2015, cap. 51',
    texto: 'Si hubo fraude, no autorizaste la operación, el servicio no se prestó o no corresponde a lo ofrecido: presenta la queja ante nosotros y avisa a tu banco o billetera dentro de los 5 días hábiles siguientes. El emisor tiene 15 días hábiles para devolverte el dinero.',
  },
  {
    icon: FileCheck2,
    titulo: 'Información y comprobante',
    norma: 'Ley 1480 de 2011, art. 50 · Ley 527 de 1999',
    texto: 'Antes de pagar ves quién presta el servicio, su RNT, el precio total y la política de cancelación. Al pagar recibes un comprobante con la referencia, y conservamos el registro de la transacción.',
  },
  {
    icon: Scale,
    titulo: 'A quién acudir',
    norma: 'Superintendencia de Industria y Comercio',
    texto: 'Primero radica tu PQR con nosotros; respondemos en máximo 15 días hábiles. Si no quedas satisfecho, puedes acudir a la SIC, autoridad de protección al consumidor. Para quejas sobre tu banco o billetera, al defensor del consumidor financiero de esa entidad o a la Superintendencia Financiera.',
  },
];

export default function MediosDePagoPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Medios de pago, seguridad y tus derechos',
          url: abs('/legal/medios-de-pago'),
          inLanguage: 'es-CO',
          about: MEDIOS.map((m) => ({ '@type': 'PaymentMethod', name: m.nombre })),
        }}
      />
      <PageHeader eyebrow="Paga tranquilo" title="Medios de pago, seguridad y tus derechos">
        Así se pagan las experiencias y los hospedajes en TravelCol, quién procesa tu dinero y qué derechos te da la ley colombiana.
      </PageHeader>
      <AvisoSoloEspanol />

      <div className="container-tc max-w-5xl space-y-16 py-12">
        <section aria-labelledby="medios">
          <h2 id="medios" className="text-2xl font-bold text-selva-900">Medios aceptados</h2>
          <p className="mt-2 text-pizarra">Todos en pesos colombianos (COP), a través de la pasarela Wompi.</p>
          <LogosPago metodos={MEDIOS_WOMPI} tamano="md" className="mt-4" etiqueta="Medios de pago con Wompi" />
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {MEDIOS.map((m, i) => (
              <li key={m.nombre} className="reveal rounded-2xl bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 transition duration-300 hover:-translate-y-1 hover:ring-naranja-400" style={{ '--reveal-delay': `${i * 80}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-naranja-100 text-naranja-700"><m.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 text-lg font-semibold text-selva-900">{m.nombre}</h3>
                <p className="mt-1.5 text-sm text-pizarra">{m.texto}</p>
                <p className="mt-3 text-xs font-medium text-selva-700">{m.marco}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-anil-100 p-4 text-sm text-tinta">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-anil-700" aria-hidden />
            Wompi también permite Botón Bancolombia y Bre-B, el sistema de pagos inmediatos del Banco de la República (transferencias en segundos, 24/7, con llaves como tu celular o cédula). Los verás al pagar cuando estén habilitados para TravelCol.
          </p>
          <p className="mt-3 text-sm text-pizarra">
            Los pagos en efectivo solo aplican a la mensualidad de negocios del directorio, registrados por la administración con su recibo. Las reservas de experiencias y hospedaje siempre se pagan en línea.
          </p>
        </section>

        <section aria-labelledby="seguridad">
          <h2 id="seguridad" className="text-2xl font-bold text-selva-900">Cómo protegemos tu pago</h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {SEGURIDAD.map((s, i) => (
              <li key={s.titulo} className="reveal flex gap-4 rounded-2xl bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5" style={{ '--reveal-delay': `${i * 80}ms` } as React.CSSProperties}>
                <s.icon className="mt-0.5 h-6 w-6 shrink-0 text-naranja-600" aria-hidden />
                <div>
                  <h3 className="font-semibold text-selva-900">{s.titulo}</h3>
                  <p className="mt-1 text-sm text-pizarra">{s.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="derechos">
          <h2 id="derechos" className="text-2xl font-bold text-selva-900">Tus derechos como consumidor</h2>
          <p className="mt-2 text-pizarra">
            La Constitución (art. 78) protege a quien compra bienes y servicios, y el Estatuto del Consumidor (Ley 1480 de 2011) lo desarrolla para el comercio electrónico.
          </p>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {DERECHOS.map((d, i) => (
              <li key={d.titulo} className="reveal rounded-2xl border border-naranja-200 bg-naranja-50/60 p-6" style={{ '--reveal-delay': `${i * 80}ms` } as React.CSSProperties}>
                <div className="flex items-center gap-3">
                  <d.icon className="h-6 w-6 text-naranja-700" aria-hidden />
                  <h3 className="text-lg font-semibold text-selva-900">{d.titulo}</h3>
                </div>
                <p className="mt-1 text-xs font-semibold tracking-wide text-naranja-800 uppercase">{d.norma}</p>
                <p className="mt-3 text-sm text-pizarra">{d.texto}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/contacto" className="btn-miel">Radicar una PQR o pedir reversión</Link>
            <Link href="/legal/cancelaciones" className="btn border border-selva-900/15 bg-white text-selva-900 hover:bg-arena">Política de cancelación</Link>
          </div>
        </section>

        <section aria-labelledby="pros" className="rounded-[2rem] bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5 sm:p-8">
          <h2 id="pros" className="text-2xl font-bold text-selva-900">¿Qué medio me conviene?</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-selva-900">
                <tr className="border-b border-selva-900/10">
                  <th scope="col" className="py-2 pr-4 font-semibold">Medio</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">A favor</th>
                  <th scope="col" className="py-2 font-semibold">Ten en cuenta</th>
                </tr>
              </thead>
              <tbody className="text-pizarra">
                <tr className="border-b border-selva-900/5"><td className="py-3 pr-4 font-medium text-selva-900">Tarjeta de crédito</td><td className="py-3 pr-4">Pagas en cuotas; la reversión del pago es más sencilla.</td><td className="py-3">Genera intereses según tu banco si difieres a varias cuotas.</td></tr>
                <tr className="border-b border-selva-900/5"><td className="py-3 pr-4 font-medium text-selva-900">Tarjeta débito</td><td className="py-3 pr-4">Sin intereses; descuento inmediato.</td><td className="py-3">Algunas débito requieren estar habilitadas para compras en línea.</td></tr>
                <tr className="border-b border-selva-900/5"><td className="py-3 pr-4 font-medium text-selva-900">PSE</td><td className="py-3 pr-4">Funciona con casi todos los bancos del país.</td><td className="py-3">Necesitas tu usuario de banca en línea; algunos bancos limitan el monto diario.</td></tr>
                <tr><td className="py-3 pr-4 font-medium text-selva-900">Nequi y Daviplata</td><td className="py-3 pr-4">Rápido desde el celular, sin tarjeta.</td><td className="py-3">Tienen topes mensuales de saldo y movimientos fijados por la regulación.</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-5 text-xs text-pizarra">
            Información general preparada con base en la normativa colombiana vigente a diciembre de 2026; no constituye asesoría legal ni financiera. Pendiente de revisión jurídica antes del lanzamiento.
          </p>
        </section>
      </div>
    </>
  );
}
