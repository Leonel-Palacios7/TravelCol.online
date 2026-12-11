/**
 * Correos con la marca de TravelCol (colores y tipografía del sitio) para cada venta concretada:
 * reservas de experiencias, reservas de hospedaje y pago de planes del directorio.
 *
 * - `saleEmail()` arma asunto y datos al momento de la venta (dentro de la misma transacción).
 * - `renderEmail()` produce HTML y texto plano al despachar la bandeja de salida.
 *
 * HTML compatible con clientes de correo: tablas, estilos en línea, 600 px y sin imágenes remotas
 * obligatorias (el logo es texto). Todo dato del usuario se escapa.
 */
import type { Prisma } from '../../generated/prisma/client';
import { aIngles } from '../../common/i18n-en';

/** Nombres de campos de correos genéricos en inglés. */
const CLAVES_EN: Record<string, string> = {
  Radicado: 'Request number', radicado: 'Request number', Tipo: 'Type', Asunto: 'Subject', 'Respuesta a más tardar': 'Answer by', response: 'Answer',
  Hola: 'Hi', Banco: 'Bank', Cuenta: 'Account', Titular: 'Holder', Aviso: 'Notice', business: 'Business',
};

const C = {
  naranja: '#f28c38', naranjaOscuro: '#c2621a', naranjaClaro: '#fde7d3',
  selva: '#17403c', selvaOscuro: '#10302d', crema: '#fffaf5', arena: '#f6eee4',
  tinta: '#1f2a28', pizarra: '#5b6664', coral: '#d9534f', menta: '#e3f4ec', borde: '#eadfd2',
};
const FUENTE = "Poppins, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

interface SaleBase {
  code: string;
  customerName: string;
  paidAt: string;
  /** Medio con el que se pagó (CARD, NEQUI, PSE, PAYPAL, CASH, TRANSFER…). */
  paymentMethod: string;
  paymentReference: string | null;
  totalCop: number;
  /** Si se cobró en otra moneda (PayPal en USD). */
  chargedAmount?: { currency: string; amount: number } | null;
  link: string;
  /** Idioma del correo (lo pone queueEmail según el destinatario). */
  _locale?: 'es' | 'en';
}
export interface ExperienceSale extends SaleBase {
  kind: 'EXPERIENCE';
  title: string;
  startsAt: string;
  participants: number;
  unitPriceCop: number;
  listUnitPriceCop: number | null;
  discountPercent: number | null;
  providerName: string;
  meetingPoint: string;
  municipality: string;
  durationMinutes: number;
  includes: string[];
  policyText: string;
  policyTextEn?: string;
}
export interface LodgingSale extends SaleBase {
  kind: 'LODGING';
  businessName: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyPrices: Array<{ date: string; priceCop: number }>;
  discountPercent: number | null;
  address: string;
  municipality: string;
  businessPhone: string;
  rntNumber: string | null;
  policyText: string;
  policyTextEn?: string;
}
export interface PlanSale extends SaleBase {
  kind: 'PLAN';
  businessName: string;
  planName: string;
  monthlyCop: number;
  months: number;
  bonusMonths: number;
  /** Desglose del regalo: bienvenida (primer pago) y plan anual (12 meses o más). */
  welcomeMonths?: number;
  annualMonths?: number;
  coverageUntil: string;
  active: boolean;
}
export type SaleInput = ExperienceSale | LodgingSale | PlanSale;

const TEMPLATE = { EXPERIENCE: 'SALE_EXPERIENCE', LODGING: 'SALE_LODGING', PLAN: 'SALE_PLAN' } as const;

export function saleEmail(input: SaleInput) {
  const subject =
    input.kind === 'EXPERIENCE' ? `¡Reserva confirmada! ${input.title} · ${input.code}`
    : input.kind === 'LODGING' ? `¡Tu hospedaje está confirmado! ${input.businessName} · ${input.code}`
    : `Pago recibido: plan ${input.planName} de ${input.businessName} · ${input.code}`;
  return { template: TEMPLATE[input.kind], subject: subject.slice(0, 200), payload: JSON.parse(JSON.stringify(input)) as Prisma.InputJsonObject };
}

// ------------------------------------------------------------------ Formato
/** Idioma del correo que se está armando (renderEmail es síncrono, así que basta una variable). */
let EN = false;
const t = (es: string, en: string) => (EN ? en : es);
const loc = () => (EN ? 'en-US' : 'es-CO');
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const cop = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;
const usd = (n: number) => `US$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString(loc(), { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fecha = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00-05:00` : iso).toLocaleDateString(loc(), { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const duracion = (min: number) => (min % 60 === 0 ? `${min / 60} h` : min > 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`);

const MEDIOS: Record<string, string> = {
  CARD: 'Tarjeta débito o crédito', NEQUI: 'Nequi', PSE: 'PSE (débito bancario)', BANCOLOMBIA_TRANSFER: 'Botón Bancolombia',
  BANCOLOMBIA_QR: 'QR Bancolombia', DAVIPLATA: 'Daviplata', PAYPAL: 'PayPal', WOMPI: 'Wompi', CASH: 'Efectivo',
  TRANSFER: 'Transferencia bancaria', BANCOLOMBIA_COLLECT: 'Corresponsal Bancolombia',
};
const MEDIOS_EN: Record<string, string> = {
  CARD: 'Debit or credit card', PSE: 'PSE (bank debit)', BANCOLOMBIA_TRANSFER: 'Bancolombia button', BANCOLOMBIA_QR: 'Bancolombia QR',
  CASH: 'Cash', TRANSFER: 'Bank transfer', BANCOLOMBIA_COLLECT: 'Bancolombia agent',
};
const medio = (m: string) => (EN ? MEDIOS_EN[m.toUpperCase()] : undefined) ?? MEDIOS[m.toUpperCase()] ?? m;

// ------------------------------------------------------------------ Bloques
const fila = (k: string, v: string, fuerte = false) =>
  `<tr><td style="padding:7px 0;color:${C.pizarra};font-size:14px;vertical-align:top">${esc(k)}</td>` +
  `<td style="padding:7px 0;text-align:right;font-size:14px;color:${C.tinta};${fuerte ? 'font-weight:700;' : ''}">${v}</td></tr>`;

const tarjeta = (titulo: string, cuerpo: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#ffffff;border:1px solid ${C.borde};border-radius:16px">` +
  `<tr><td style="padding:18px 22px 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:${C.naranjaOscuro}">${esc(titulo)}</td></tr>` +
  `<tr><td style="padding:0 22px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cuerpo}</table></td></tr></table>`;

const boton = (texto: string, href: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px auto 22px"><tr><td style="border-radius:999px;background:${C.naranja}">` +
  `<a href="${esc(href)}" style="display:inline-block;padding:14px 30px;font-family:${FUENTE};font-size:15px;font-weight:700;color:${C.tinta};text-decoration:none;border-radius:999px">${esc(texto)}</a></td></tr></table>`;

const parrafo = (t: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${C.tinta}">${t}</p>`;

function layout(opts: { preheader: string; etiqueta: string; titulo: string; cuerpo: string; webUrl: string }) {
  const { preheader, etiqueta, titulo, cuerpo, webUrl } = opts;
  const anio = new Date().getFullYear();
  return `<!DOCTYPE html><html lang="${EN ? 'en' : 'es-CO'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.arena};font-family:${FUENTE}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.arena}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
  <tr><td style="padding:0 6px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="font-size:24px;font-weight:800;color:${C.selva};letter-spacing:-.02em">Travel<span style="color:${C.naranja}">Col</span><span style="font-size:13px;font-weight:600;color:${C.pizarra}">.online</span></td>
      <td style="text-align:right;font-size:12px;color:${C.pizarra}">${t('Turismo local en Cundinamarca', 'Local tourism in Cundinamarca')}</td>
    </tr></table>
  </td></tr>
  <tr><td style="background:${C.selva};border-radius:22px 22px 0 0;padding:30px 30px 26px;background-image:linear-gradient(135deg,${C.selvaOscuro},${C.selva})">
    <p style="margin:0 0 10px"><span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${C.naranja};color:${C.tinta};font-size:12px;font-weight:700">${esc(etiqueta)}</span></p>
    <h1 style="margin:0;font-size:26px;line-height:1.25;color:#ffffff;font-weight:700">${esc(titulo)}</h1>
  </td></tr>
  <tr><td style="height:6px;background:${C.naranja};background-image:linear-gradient(90deg,${C.naranja},#f7b267,${C.naranja})"></td></tr>
  <tr><td style="background:${C.crema};border-radius:0 0 22px 22px;padding:28px 28px 10px">
    ${cuerpo}
  </td></tr>
  <tr><td style="padding:22px 18px 8px;text-align:center;font-size:12px;line-height:1.6;color:${C.pizarra}">
    ${t('¿Necesitas ayuda? Escríbenos desde', 'Need help? Write to us at')} <a href="${esc(webUrl)}/contacto" style="color:${C.naranjaOscuro}">${esc(webUrl.replace(/^https?:\/\//, ''))}/contacto</a> ${t('con tu código de reserva.', 'with your booking code.')}<br>
    ${t('Este correo es el comprobante de tu compra en TravelCol.online. La factura electrónica, cuando aplique, se envía por separado según las normas de la DIAN.', 'This email is the receipt for your purchase on TravelCol.online. The electronic invoice, when applicable, is sent separately under DIAN rules.')}<br>
    ${t('Tratamos tus datos conforme a la Ley 1581 de 2012 y nuestra', 'We process your data under Colombian Law 1581 of 2012 and our')} <a href="${esc(webUrl)}/legal/privacidad" style="color:${C.naranjaOscuro}">${t('política de datos', 'data policy')}</a>.
    ${t('Denuncia la explotación sexual de niñas, niños y adolescentes: Línea 141 del ICBF (Ley 679 de 2001).', 'Report the sexual exploitation of children and adolescents: ICBF line 141 (Law 679 of 2001).')}<br>
    © ${anio} TravelCol.online · Villeta · Sasaima · La Vega, Cundinamarca, Colombia
  </td></tr>
</table></td></tr></table></body></html>`;
}

function pagoBloque(p: SaleBase) {
  let filas = fila(t('Fecha del pago', 'Payment date'), esc(fechaHora(p.paidAt))) + fila(t('Medio de pago', 'Payment method'), esc(medio(p.paymentMethod)));
  if (p.paymentReference) filas += fila(t('Referencia', 'Reference'), `<span style="font-family:monospace">${esc(p.paymentReference)}</span>`);
  if (p.chargedAmount) filas += fila(t('Cobrado en tu cuenta', 'Charged to your account'), esc(p.chargedAmount.currency === 'USD' ? usd(p.chargedAmount.amount) : `${p.chargedAmount.amount} ${p.chargedAmount.currency}`), true);
  filas += fila(t('Total pagado', 'Total paid'), `<span style="font-size:18px;color:${C.selva}">${esc(cop(p.totalCop))}</span>`, true);
  return tarjeta(t('Pago', 'Payment'), filas);
}

// ------------------------------------------------------------------ Plantillas de venta
function experiencia(p: ExperienceSale, web: string) {
  const precio = p.listUnitPriceCop && p.discountPercent
    ? `<span style="text-decoration:line-through;color:${C.pizarra}">${esc(cop(p.listUnitPriceCop))}</span> ${esc(cop(p.unitPriceCop))} <span style="color:${C.coral};font-weight:700">(−${p.discountPercent} %)</span>`
    : esc(cop(p.unitPriceCop));
  const cuerpo =
    parrafo(t(`Hola, <strong>${esc(p.customerName)}</strong>. Tu pago fue aprobado y tu cupo quedó asegurado. Guarda este correo: es tu comprobante.`, `Hi, <strong>${esc(p.customerName)}</strong>. Your payment was approved and your spot is secured. Keep this email: it is your receipt.`)) +
    tarjeta(t('Tu experiencia', 'Your experience'),
      fila(t('Código de reserva', 'Booking code'), `<span style="font-family:monospace;font-size:16px;font-weight:700;color:${C.naranjaOscuro}">${esc(p.code)}</span>`) +
      fila(t('Experiencia', 'Experience'), `<strong>${esc(p.title)}</strong>`) +
      fila(t('Fecha y hora', 'Date and time'), esc(fechaHora(p.startsAt))) +
      fila(t('Duración', 'Duration'), esc(duracion(p.durationMinutes))) +
      fila(t('Personas', 'People'), String(p.participants)) +
      fila(t('Precio por persona', 'Price per person'), precio) +
      fila(t('Anfitrión', 'Host'), esc(p.providerName)) +
      fila(t('Municipio', 'Town'), esc(`${p.municipality}, Cundinamarca`)) +
      fila(t('Punto de encuentro', 'Meeting point'), esc(p.meetingPoint))) +
    (p.includes.length
      ? tarjeta(t('Incluye', 'Includes'), `<tr><td style="font-size:14px;line-height:1.7;color:${C.tinta}">${p.includes.map((i) => `✓ ${esc(i)}`).join('<br>')}</td></tr>`)
      : '') +
    pagoBloque(p) +
    tarjeta(t('Antes de tu viaje', 'Before your trip'),
      `<tr><td style="font-size:14px;line-height:1.7;color:${C.tinta}">` +
      t(`• Llega 15 minutos antes al punto de encuentro con tu documento de identidad.<br>` +
      `• Lleva ropa cómoda, protector solar e hidratación; en tierra caliente el sol es fuerte.<br>` +
      `• Puedes escribirle al anfitrión desde tu cuenta si tienes dudas.<br>` +
      `• <strong>Cancelación:</strong> ${esc(p.policyText)}`,
      `• Arrive 15 minutes early at the meeting point with your ID.<br>` +
      `• Bring comfortable clothes, sunscreen and water; the sun is strong in the warm lowlands.<br>` +
      `• You can message the host from your account if you have questions.<br>` +
      `• <strong>Cancellation:</strong> ${esc(p.policyTextEn ?? p.policyText)}`) + `</td></tr>`) +
    boton(t('Ver mi reserva', 'View my booking'), `${web}${p.link}`);
  return { titulo: t('¡Tu reserva está confirmada!', 'Your booking is confirmed!'), etiqueta: t('Experiencia', 'Experience'), preheader: `${p.title} · ${fechaHora(p.startsAt)} · ${p.code}`, cuerpo };
}

function hospedaje(p: LodgingSale, web: string) {
  const noches = p.nightlyPrices.slice(0, 14).map((n) => fila(fecha(n.date), esc(cop(n.priceCop)))).join('');
  const cuerpo =
    parrafo(t(`Hola, <strong>${esc(p.customerName)}</strong>. ¡Ya tienes dónde descansar! Tu pago fue aprobado y ${esc(p.businessName)} te espera.`, `Hi, <strong>${esc(p.customerName)}</strong>. You have a place to stay! Your payment was approved and ${esc(p.businessName)} is expecting you.`)) +
    tarjeta(t('Tu estadía', 'Your stay'),
      fila(t('Código de reserva', 'Booking code'), `<span style="font-family:monospace;font-size:16px;font-weight:700;color:${C.naranjaOscuro}">${esc(p.code)}</span>`) +
      fila(t('Hospedaje', 'Lodging'), `<strong>${esc(p.businessName)}</strong>`) +
      fila(t('Habitación', 'Room'), esc(p.roomName)) +
      fila(t('Llegada', 'Check-in'), esc(fecha(p.checkIn))) +
      fila(t('Salida', 'Check-out'), esc(fecha(p.checkOut))) +
      fila(t('Noches', 'Nights'), String(p.nights)) +
      fila(t('Huéspedes', 'Guests'), String(p.guests)) +
      fila(t('Dirección', 'Address'), esc(`${p.address}, ${p.municipality}`)) +
      fila(t('Teléfono del hospedaje', 'Lodging phone'), esc(p.businessPhone)) +
      (p.rntNumber ? fila(t('RNT del prestador', 'Provider RNT'), esc(p.rntNumber)) : '')) +
    (noches ? tarjeta(p.discountPercent ? t(`Precio por noche (oferta −${p.discountPercent} % aplicada)`, `Price per night (−${p.discountPercent}% deal applied)`) : t('Precio por noche', 'Price per night'), noches) : '') +
    pagoBloque(p) +
    tarjeta(t('Para tu llegada', 'For your arrival'),
      `<tr><td style="font-size:14px;line-height:1.7;color:${C.tinta}">` +
      t(`• Presenta tu documento de identidad y el código de reserva al registrarte.<br>` +
      `• Por ley, los hospedajes diligencian la tarjeta de registro hotelero de cada huésped.<br>` +
      `• Los menores de edad deben ir con sus padres o con autorización escrita.<br>` +
      `• <strong>Cancelación:</strong> ${esc(p.policyText)}`,
      `• Show your ID and booking code at check-in.<br>` +
      `• By law, lodgings fill in a hotel registration card for each guest.<br>` +
      `• Minors must travel with their parents or with written authorization.<br>` +
      `• <strong>Cancellation:</strong> ${esc(p.policyTextEn ?? p.policyText)}`) + `</td></tr>`) +
    boton(t('Ver mi reserva', 'View my booking'), `${web}${p.link}`);
  return { titulo: t('¡Tu hospedaje está confirmado!', 'Your stay is confirmed!'), etiqueta: t('Hospedaje', 'Lodging'), preheader: `${p.businessName} · ${p.checkIn} ${t('a', 'to')} ${p.checkOut} · ${p.code}`, cuerpo };
}

/** Texto del regalo de meses: bienvenida, plan anual o ambos. */
function regalo(p: PlanSale) {
  const anual = p.annualMonths ?? 0;
  const bienvenida = p.welcomeMonths ?? (anual ? 0 : p.bonusMonths);
  const partes: string[] = [];
  if (bienvenida) partes.push(t(`por ser negocio nuevo, <strong>${bienvenida} mes adicional</strong>`, `as a new business, <strong>${bienvenida} extra month</strong>`));
  if (anual) partes.push(t(`por pagar el plan anual o más, <strong>${anual} mes adicional</strong>`, `for paying a yearly plan or longer, <strong>${anual} extra month</strong>`));
  return t(`<strong>¡Gracias!</strong> Te regalamos ${partes.join(' y ')} de publicación, sin costo.`, `<strong>Thank you!</strong> You get ${partes.join(' and ')} of listing, free of charge.`);
}

function plan(p: PlanSale, web: string) {
  const meses = `${p.months} ${p.months === 1 ? t('mes', 'month') : t('meses', 'months')}`;
  const cuerpo =
    parrafo(t(`Hola, <strong>${esc(p.customerName)}</strong>. Recibimos el pago del plan de <strong>${esc(p.businessName)}</strong>. Gracias por confiar en TravelCol para mostrar tu negocio.`, `Hi, <strong>${esc(p.customerName)}</strong>. We received the plan payment for <strong>${esc(p.businessName)}</strong>. Thank you for trusting TravelCol to showcase your business.`)) +
    (p.bonusMonths > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:${C.naranjaClaro};border-radius:16px"><tr><td style="padding:16px 20px;font-size:15px;color:${C.tinta}">🎁 ${regalo(p)}</td></tr></table>`
      : '') +
    tarjeta(t('Tu plan', 'Your plan'),
      fila(t('Cuota', 'Invoice'), `<span style="font-family:monospace;font-weight:700;color:${C.naranjaOscuro}">${esc(p.code)}</span>`) +
      fila(t('Negocio', 'Business'), `<strong>${esc(p.businessName)}</strong>`) +
      fila(t('Plan', 'Plan'), esc(p.planName)) +
      fila(t('Precio mensual', 'Monthly price'), esc(cop(p.monthlyCop))) +
      fila(t('Meses pagados', 'Months paid'), esc(meses)) +
      (p.bonusMonths ? fila(t('Meses de regalo', 'Bonus months'), `<span style="color:${C.naranjaOscuro};font-weight:700">+${p.bonusMonths}</span>`) : '') +
      fila(t('Publicado hasta', 'Listed until'), `<strong>${esc(fecha(p.coverageUntil))}</strong>`) +
      fila(t('Estado', 'Status'), p.active ? `<span style="color:#1b7a52;font-weight:700">${t('Publicado', 'Listed')}</span>` : `<span style="color:${C.coral};font-weight:700">${t('Con cuotas pendientes', 'With pending invoices')}</span>`)) +
    pagoBloque(p) +
    tarjeta(t('Tus garantías', 'Your guarantees'),
      `<tr><td style="font-size:14px;line-height:1.7;color:${C.tinta}">` +
      t(`• Sin permanencia: puedes dejar de renovar cuando quieras.<br>` +
      `• Misma comisión en todos los planes: 8 % en hospedaje y 12 % en experiencias, más la pasarela.<br>` +
      `• Te avisamos antes del vencimiento y tienes días de gracia.<br>` +
      `• Mejora tu ficha con fotos reales: los negocios con fotos reciben más visitas.`,
      `• No lock-in: stop renewing whenever you want.<br>` +
      `• Same commission on every plan: 8% on lodging and 12% on experiences, plus the payment gateway.<br>` +
      `• We remind you before it expires and you get grace days.<br>` +
      `• Improve your listing with real photos: businesses with photos get more visits.`) + `</td></tr>`) +
    boton(t('Ir a mis negocios', 'Go to my businesses'), `${web}${p.link}`);
  return { titulo: t('Pago de tu plan recibido', 'Plan payment received'), etiqueta: t('Plan de publicación', 'Listing plan'), preheader: `${p.planName} · ${meses} · ${t('publicado hasta', 'listed until')} ${fecha(p.coverageUntil)}`, cuerpo };
}

/** Correos que no son de venta (bienvenida, PQR, mensajes…): mismo diseño, texto genérico. */
function generico(subject: string, payload: Record<string, unknown>, web: string) {
  const lineas = Object.entries(payload)
    .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
    .filter(([k]) => !/token|password|secret|^_/i.test(k))
    .map(([k, v]) => (k === 'link' ? '' : fila(EN ? (CLAVES_EN[k] ?? k) : k, esc(EN && typeof v === 'string' ? aIngles(v) : v))))
    .join('');
  const link = typeof payload.link === 'string' ? payload.link : null;
  const cuerpo = parrafo(t('Tenemos una novedad sobre tu cuenta en TravelCol.', 'There is an update about your TravelCol account.')) + (lineas ? tarjeta(t('Detalle', 'Details'), lineas) : '') + (link ? boton(t('Abrir en TravelCol', 'Open in TravelCol'), link.startsWith('http') ? link : `${web}${link}`) : '');
  return { titulo: subject, etiqueta: 'TravelCol', preheader: subject, cuerpo };
}

export function renderEmail(template: string, subject: string, payload: unknown, webUrl: string): { html: string; text: string } {
  const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  EN = p._locale === 'en';
  const web = webUrl.replace(/\/$/, '');
  const parts =
    template === 'SALE_EXPERIENCE' ? experiencia(p as unknown as ExperienceSale, web)
    : template === 'SALE_LODGING' ? hospedaje(p as unknown as LodgingSale, web)
    : template === 'SALE_PLAN' ? plan(p as unknown as PlanSale, web)
    : generico(subject, p, web);
  const html = layout({ ...parts, webUrl: web });
  return { html, text: toText(html) };
}

/** Versión en texto plano (clientes sin HTML y filtros antispam). */
function toText(html: string) {
  let t = html
    .replace(/<head>[\s\S]*?<\/head>/i, '')
    .replace(/<div style="display:none[^>]*>[\s\S]*?<\/div>/i, '')
    .replace(/<\/(tr|p|h1|table)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/td>\s*<td[^>]*>/gi, ': ')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/gi, '$2 ($1)');
  // Quita etiquetas hasta que no quede ninguna (evita restos como "<scr<script>ipt>").
  let prev: string;
  do {
    prev = t;
    t = t.replace(/<[^>]*>/g, '');
  } while (t !== prev);
  // Decodifica entidades en una sola pasada, sin reinterpretar el resultado.
  // Los signos < y > se dejan como texto inocuo: es la parte text/plain del correo.
  return t
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_m, e: string) => TEXT_ENTITIES[e] ?? '')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

const TEXT_ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '‹', gt: '›', quot: '"', '#39': "'" };
