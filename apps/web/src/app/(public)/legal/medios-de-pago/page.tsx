import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Check, CreditCard, Globe, KeyRound, Landmark, Lock, ShieldCheck, Smartphone, Undo2, Wallet, X } from 'lucide-react';
import { migasJsonLd } from '@/lib/seo';
import { PageHeader } from '@/components/ui/PageHeader';
import { LegalLayout } from '@/components/legal/LegalNav';
import { JsonLd } from '@/components/seo/JsonLd';

import { getT } from '@/lib/i18n/server';
export const metadata: Metadata = {
  title: 'Medios de pago: PSE, Nequi, Daviplata, tarjetas y PayPal',
  description:
    'Cómo pagas en TravelCol.online con Wompi: PSE, Nequi, Daviplata, tarjetas débito y crédito, y PayPal para planes de negocios. Seguridad, normas colombianas, reversión del pago, 4x1000 y consejos contra el fraude.',
  alternates: { canonical: '/legal/medios-de-pago' },
};

const MEDIOS = [
  {
    icon: Landmark,
    nombre: 'PSE',
    que: 'Débito directo desde tu cuenta de ahorros o corriente en cualquier banco afiliado. Lo opera ACH Colombia, entidad vigilada por la Superintendencia Financiera.',
    como: 'Eliges tu banco, entras a su portal y autorizas el pago con la clave y el segundo factor que tu banco te exige.',
    pros: ['Funciona con casi todos los bancos del país', 'El dinero sale de tu cuenta: no generas deuda', 'Tu banco autentica la operación'],
    contras: ['Necesitas usuario de banca en línea', 'Algunos bancos fijan topes diarios', 'Si el banco tarda en responder, la reserva puede quedar en espera unos minutos'],
  },
  {
    icon: Smartphone,
    nombre: 'Nequi',
    que: 'Billetera digital del Grupo Bancolombia. Funciona como un depósito de bajo monto, figura regulada por el Decreto 2555 de 2010 y vigilada por la Superintendencia Financiera.',
    como: 'Recibes una notificación en la app de Nequi y apruebas el pago con tu clave o biometría.',
    pros: ['Pagas desde el celular en segundos', 'Exenta del 4x1000 hasta 65 UVT al mes', 'No necesitas tarjeta'],
    contras: ['Tiene topes de saldo y movimientos mensuales', 'Debes tener saldo suficiente', 'Necesitas datos o conexión en el celular'],
  },
  {
    icon: Wallet,
    nombre: 'Daviplata',
    que: 'Billetera digital de Banco Davivienda, también como depósito de bajo monto vigilado por la Superintendencia Financiera.',
    como: 'Ingresas tu número, recibes un código o notificación de Daviplata y confirmas el pago.',
    pros: ['Pagas desde el celular', 'Exenta del 4x1000 hasta 65 UVT al mes', 'Útil si no tienes cuenta bancaria tradicional'],
    contras: ['Tiene topes de saldo y movimientos mensuales', 'Debes tener saldo suficiente', 'Algunas funciones dependen de la app'],
  },
  {
    icon: CreditCard,
    nombre: 'Tarjetas débito y crédito',
    que: 'Visa, Mastercard y otras franquicias aceptadas por Wompi, emitidas por bancos colombianos o extranjeros.',
    como: 'Escribes los datos de la tarjeta en el formulario seguro de Wompi; tu banco puede pedirte una verificación adicional.',
    pros: ['Puedes diferir a cuotas con tarjeta de crédito', 'Aceptada para viajeros extranjeros', 'Protección de reversión y contracargos'],
    contras: ['La crédito genera intereses si difieres', 'Tu banco puede bloquear compras en línea por seguridad', 'La débito puede tener 4x1000 si tu cuenta no está marcada como exenta'],
  },
  {
    icon: Globe,
    nombre: 'PayPal',
    que: 'Billetera internacional de PayPal. En TravelCol está disponible para pagar los planes de los negocios; el cobro se hace en dólares (USD) convertidos desde el precio en pesos con la tasa que se muestra antes de pagar. PayPal es una empresa extranjera: no es una entidad vigilada por la Superintendencia Financiera de Colombia.',
    como: 'Eliges «Pagar con PayPal», inicias sesión en PayPal y apruebas el pago; al volver, nuestro servidor confirma con PayPal el importe antes de registrar tu pago.',
    pros: ['Útil si tienes saldo o tarjetas guardadas en PayPal', 'No compartes los datos de tu tarjeta con TravelCol', 'Programa de protección al comprador de PayPal'],
    contras: ['Cobro en dólares: tu banco puede aplicar tasa de cambio y comisiones', 'Las disputas se tramitan con PayPal y sus condiciones', 'Por ahora no está disponible para reservas de experiencias ni hospedaje'],
  },
];

const NORMAS = [
  ['Ley 1480 de 2011, art. 50', 'En comercio electrónico debemos informarte el precio total, darte un resumen del pedido y un comprobante, y usar mecanismos de seguridad confiables.'],
  ['Ley 1480 de 2011, art. 51 y Decreto 587 de 2016', 'Reversión del pago: si hay fraude, la operación no fue solicitada o el servicio no se prestó, puedes pedirla en 5 días hábiles y debe hacerse efectiva en 15 días hábiles.'],
  ['Ley 1328 de 2009', 'Régimen de protección al consumidor financiero: tu banco o billetera debe informarte con claridad y atender tus quejas; también puedes acudir a su Defensor del Consumidor Financiero.'],
  ['Decreto 2555 de 2010', 'Regula a las entidades financieras y los depósitos de bajo monto como Nequi y Daviplata.'],
  ['Decreto 1692 de 2020', 'Regula los sistemas de pago de bajo valor y las actividades de adquirencia y de pasarelas de pago.'],
  ['Estatuto Tributario, art. 879', 'Las cuentas y depósitos de bajo monto están exentos del gravamen a los movimientos financieros (4x1000) hasta 65 UVT al mes.'],
  ['Régimen cambiario (Ley 9 de 1991 y normas del Banco de la República)', 'Los pagos en moneda extranjera, como los de PayPal en dólares, se rigen por el régimen cambiario; tu banco liquida la conversión a pesos.'],
  ['Ley 1581 de 2012', 'Tus datos de pago son datos personales: solo se usan para procesar el pago y con medidas de seguridad.'],
];

const CONSEJOS = [
  'TravelCol nunca te pedirá claves, códigos OTP ni el CVV por teléfono, WhatsApp o correo.',
  'Paga solo desde la página de tu reserva en TravelCol; el formulario de pago es de Wompi y la conexión está cifrada.',
  'Desconfía de "anfitriones" que te pidan pagar por fuera de la plataforma o a una cuenta personal: pierdes la protección del pago.',
  'Revisa el valor y el comercio antes de aprobar en tu banco, Nequi o Daviplata.',
  'Guarda el código de tu reserva y la referencia del pago: los necesitas para cualquier reclamo.',
];

export default async function MediosDePagoPage() {
  const t = await getT();
  return (
    <>
      <JsonLd data={migasJsonLd([{ nombre: 'Inicio', ruta: '/' }, { nombre: 'Legal', ruta: '/legal' }, { nombre: 'Medios de pago', ruta: '/legal/medios-de-pago' }])} />
      <PageHeader eyebrow={t('Pagos seguros')} title={t('Medios de pago')}>
        {t('Todos los pagos se procesan con Wompi, pasarela del Grupo Bancolombia. TravelCol no recibe ni guarda los datos de tu tarjeta ni tus claves bancarias.')}
      </PageHeader>
      <LegalLayout actual="/legal/medios-de-pago">
        <div className="space-y-12">
          <section aria-labelledby="como">
            <h2 id="como" className="text-2xl font-bold text-selva-900">{t('Cómo funciona el pago')}</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                ['Reservas', 'Apartamos tus cupos y calculamos el precio total en nuestro servidor.'],
                ['Pagas en Wompi', 'Eliges PSE, Nequi, Daviplata o tarjeta y autorizas con tu entidad.'],
                ['Confirmamos', 'La reserva se confirma solo cuando Wompi nos reporta el pago aprobado y lo verificamos con su firma digital.'],
              ].map(([tit, d], i) => (
                <li key={tit} className="rounded-xl2 bg-white p-5 shadow-tarjeta ring-1 ring-selva-900/5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-naranja-500 font-bold text-tinta">{i + 1}</span>
                  <h3 className="mt-3 font-semibold text-selva-900">{t(tit!)}</h3>
                  <p className="mt-1 text-sm text-pizarra">{t(d!)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="medios">
            <h2 id="medios" className="text-2xl font-bold text-selva-900">{t('Medios aceptados: qué son, pros y contras')}</h2>
            <div className="mt-5 space-y-5">
              {MEDIOS.map((m) => (
                <article key={m.nombre} className="rounded-xl2 bg-white p-6 shadow-tarjeta ring-1 ring-selva-900/5">
                  <h3 className="flex items-center gap-3 text-lg font-bold text-selva-900">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-naranja-100 text-naranja-700"><m.icon className="h-5 w-5" aria-hidden /></span>
                    {t(m.nombre)}
                  </h3>
                  <p className="mt-3 text-sm text-pizarra">{t(m.que)}</p>
                  <p className="mt-2 text-sm text-pizarra"><strong className="text-selva-900">{t('Cómo pagas:')}</strong> {t(m.como)}</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <ul className="space-y-1.5" aria-label={t('Ventajas de {m}', { m: t(m.nombre) })}>
                      {m.pros.map((p) => <li key={p} className="flex gap-2 text-sm text-tinta"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-600" aria-hidden />{t(p)}</li>)}
                    </ul>
                    <ul className="space-y-1.5" aria-label={t('Desventajas de {m}', { m: t(m.nombre) })}>
                      {m.contras.map((p) => <li key={p} className="flex gap-2 text-sm text-tinta"><X className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" aria-hidden />{t(p)}</li>)}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-4 text-xs text-pizarra">{t('Los topes y exenciones de Nequi y Daviplata se expresan en UVT y cambian cada año; consulta los valores vigentes en la app de tu entidad.')}</p>
          </section>

          <section aria-labelledby="seguridad" className="rounded-xl2 bg-gradient-to-br from-selva-900 to-selva-800 p-6 text-white">
            <h2 id="seguridad" className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="h-6 w-6 text-miel-300" aria-hidden />{t('Seguridad del pago')}</h2>
            <ul className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />{t('Conexión cifrada (HTTPS) en todo el sitio y en el formulario de Wompi.')}</li>
              <li className="flex gap-2"><CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />{t('Los datos de tarjeta van directo a Wompi, que opera bajo el estándar de seguridad de la industria de tarjetas (PCI DSS).')}</li>
              <li className="flex gap-2"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />{t('Verificamos la firma digital de cada notificación de Wompi antes de confirmar tu reserva.')}</li>
              <li className="flex gap-2"><Undo2 className="mt-0.5 h-4 w-4 shrink-0 text-miel-300" aria-hidden />{t('Cada pago y reembolso queda registrado en un libro contable que no se puede alterar.')}</li>
            </ul>
          </section>

          <section aria-labelledby="normas">
            <h2 id="normas" className="text-2xl font-bold text-selva-900">{t('Normas colombianas que te protegen')}</h2>
            <ul className="mt-4 divide-y divide-selva-900/5 rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5">
              {NORMAS.map(([n, txt]) => (
                <li key={n} className="grid gap-1 p-4 sm:grid-cols-[13rem_1fr]">
                  <span className="text-sm font-semibold text-selva-900">{t(n!)}</span>
                  <span className="text-sm text-pizarra">{t(txt!)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="reversion">
            <h2 id="reversion" className="text-2xl font-bold text-selva-900">{t('Si algo sale mal: reversión del pago')}</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm text-pizarra marker:font-semibold marker:text-naranja-700">
              <li>{t('Escríbenos en')} <Link href="/contacto" className="font-semibold text-naranja-700 hover:underline">{t('Contacto y PQR')}</Link> {t('dentro de los 5 días hábiles siguientes a cuando supiste del problema, con el código de la reserva.')}</li>
              <li>{t('En el mismo plazo, avisa a tu banco, Nequi o Daviplata que pides la reversión.')}</li>
              <li>{t('Los participantes del pago tienen hasta 15 días hábiles para devolverte el dinero.')}</li>
              <li>{t('Si no te responden, acude a la Superintendencia de Industria y Comercio o, frente a tu entidad financiera, a su Defensor del Consumidor Financiero o a la Superintendencia Financiera.')}</li>
            </ol>
            <p className="mt-3 text-sm text-pizarra">{t('Para cancelaciones normales consulta la')} <Link href="/legal/cancelaciones" className="font-semibold text-naranja-700 hover:underline">{t('política de cancelación y reembolsos')}</Link>.</p>
          </section>

          <section aria-labelledby="consejos" className="rounded-xl2 border border-miel-400 bg-miel-100 p-6">
            <h2 id="consejos" className="flex items-center gap-2 text-xl font-bold text-selva-900"><AlertTriangle className="h-5 w-5 text-naranja-700" aria-hidden />{t('Consejos contra el fraude')}</h2>
            <ul className="mt-3 space-y-2">
              {CONSEJOS.map((c) => <li key={c} className="flex gap-2 text-sm text-tinta"><Check className="mt-0.5 h-4 w-4 shrink-0 text-selva-700" aria-hidden />{t(c)}</li>)}
            </ul>
          </section>

          <p className="text-xs text-pizarra">{t('Información general actualizada a diciembre de 2026. Las condiciones de cada medio de pago (topes, costos y horarios) las define tu entidad financiera.')}</p>
        </div>
      </LegalLayout>
    </>
  );
}
