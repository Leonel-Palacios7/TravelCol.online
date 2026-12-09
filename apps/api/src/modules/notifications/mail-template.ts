/**
 * Plantilla de correo con la marca de TravelCol.online (colores, logo en texto y tono).
 * HTML de tablas con estilos en línea: es lo que renderizan bien Gmail, Outlook y los
 * clientes del celular. Siempre se genera también la versión de texto plano.
 */

const C = {
  selva: '#17403c',
  selvaOscuro: '#10302d',
  selvaClaro: '#eaf7f1',
  naranja: '#f28c38',
  naranjaOscuro: '#c2561a',
  naranjaClaro: '#fff6ee',
  miel: '#f2b93b',
  crema: '#fffaf5',
  tinta: '#2a1e17',
  pizarra: '#66574d',
};

export interface SaleEmail {
  /** Nombre de quien recibe el correo. */
  nombre: string;
  /** Texto corto sobre el encabezado, p. ej. "Reserva confirmada". */
  etiqueta: string;
  titulo: string;
  intro: string;
  /** Detalle de la compra: etiqueta y valor. */
  detalle: [string, string][];
  /** Total pagado ya formateado (p. ej. "$ 84.000"). */
  total?: string;
  boton?: { texto: string; url: string };
  /** Recomendaciones o condiciones que el cliente debe conocer. */
  notas?: string[];
  /** Pie legal: por qué recibe este correo. */
  motivo: string;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const MEDIOS: Record<string, string> = {
  NEQUI: 'Nequi', DAVIPLATA: 'Daviplata', PSE: 'PSE', CARD: 'Tarjeta', BANCOLOMBIA_TRANSFER: 'Transferencia Bancolombia',
  BANCOLOMBIA_QR: 'QR Bancolombia', WOMPI: 'Wompi', PAYPAL: 'PayPal', TRANSFERENCIA: 'Transferencia bancaria', EFECTIVO: 'Efectivo', OTRO: 'Otro',
};
/** Nombre legible del medio de pago (Nequi, PSE, Tarjeta, PayPal…). */
export const medioPago = (m: string | null | undefined) => (m ? (MEDIOS[m] ?? m) : 'Wompi');

export const pesos = (cop: number) => `$ ${cop.toLocaleString('es-CO')}`;

export const fechaLarga = (d: Date | string, conHora = false) =>
  new Date(d).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(conHora ? { hour: 'numeric', minute: '2-digit' } : {}),
  });

export function renderSaleEmail(e: SaleEmail, webUrl: string): { html: string; text: string } {
  const filas = e.detalle
    .map(
      ([k, v], i) => `
        <tr>
          <td style="padding:10px 0;${i ? `border-top:1px solid #efe6dd;` : ''}color:${C.pizarra};font-size:14px;">${esc(k)}</td>
          <td style="padding:10px 0;${i ? `border-top:1px solid #efe6dd;` : ''}color:${C.tinta};font-size:14px;font-weight:600;text-align:right;">${esc(v)}</td>
        </tr>`,
    )
    .join('');
  const total = e.total
    ? `
        <tr>
          <td style="padding:14px 0 0;border-top:2px solid ${C.selva};color:${C.selva};font-size:16px;font-weight:700;">Total pagado</td>
          <td style="padding:14px 0 0;border-top:2px solid ${C.selva};color:${C.naranjaOscuro};font-size:20px;font-weight:800;text-align:right;">${esc(e.total)}</td>
        </tr>`
    : '';
  const boton = e.boton
    ? `<tr><td align="center" style="padding:8px 32px 28px;">
         <a href="${esc(e.boton.url)}" style="display:inline-block;background:${C.naranja};color:${C.tinta};text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:999px;">${esc(e.boton.texto)}</a>
       </td></tr>`
    : '';
  const notas = e.notas?.length
    ? `<tr><td style="padding:0 32px 28px;">
         <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.selvaClaro};border-radius:14px;">
           <tr><td style="padding:16px 20px;">
             <p style="margin:0 0 8px;color:${C.selva};font-weight:700;font-size:14px;">Ten en cuenta</p>
             ${e.notas.map((n) => `<p style="margin:0 0 6px;color:${C.tinta};font-size:13px;line-height:1.5;">• ${esc(n)}</p>`).join('')}
           </td></tr>
         </table>
       </td></tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(e.titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.crema};font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif;">
<span style="display:none;max-height:0;overflow:hidden;">${esc(e.intro)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.crema};">
  <tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 8px 30px rgba(23,64,60,.08);">
      <tr><td style="background:${C.selva};background-image:linear-gradient(135deg,${C.selvaOscuro},${C.selva} 60%,#2a645e);padding:28px 32px;">
        <p style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-.3px;">Travel<span style="color:${C.naranja};">Col</span><span style="font-size:14px;font-weight:500;color:#d4eee3;">.online</span></p>
        <p style="margin:18px 0 0;display:inline-block;background:${C.miel};color:${C.tinta};font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;">${esc(e.etiqueta)}</p>
        <h1 style="margin:12px 0 0;font-size:26px;line-height:1.25;color:#ffffff;">${esc(e.titulo)}</h1>
      </td></tr>
      <tr><td style="height:6px;background:linear-gradient(90deg,${C.naranja},${C.miel});font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:28px 32px 8px;">
        <p style="margin:0;color:${C.tinta};font-size:16px;">Hola, <strong>${esc(e.nombre)}</strong>:</p>
        <p style="margin:12px 0 0;color:${C.tinta};font-size:15px;line-height:1.6;">${esc(e.intro)}</p>
      </td></tr>
      ${filas || total ? `<tr><td style="padding:16px 32px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.naranjaClaro};border-radius:16px;">
          <tr><td style="padding:18px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${filas}${total}</table>
          </td></tr>
        </table>
      </td></tr>` : '<tr><td style="height:16px;"></td></tr>'}
      ${boton}
      ${notas}
      <tr><td style="padding:22px 32px;background:${C.crema};border-top:1px solid #f3e9df;">
        <p style="margin:0;color:${C.pizarra};font-size:12px;line-height:1.6;">${esc(e.motivo)}</p>
        <p style="margin:10px 0 0;color:${C.pizarra};font-size:12px;line-height:1.6;">
          ¿Necesitas ayuda? Escríbenos desde <a href="${esc(webUrl)}/contacto" style="color:${C.naranjaOscuro};">${esc(webUrl.replace(/^https?:\/\//, ''))}/contacto</a>.
          Consulta tus derechos de retracto y reversión del pago en <a href="${esc(webUrl)}/legal/medios-de-pago" style="color:${C.naranjaOscuro};">Medios de pago</a>
          y el tratamiento de tus datos en <a href="${esc(webUrl)}/legal/tus-datos" style="color:${C.naranjaOscuro};">Tus datos personales</a>.
        </p>
        <p style="margin:12px 0 0;color:${C.selva};font-size:12px;font-weight:700;">TravelCol.online · Villeta, Sasaima y La Vega, Cundinamarca</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;

  const text = [
    `TravelCol.online — ${e.etiqueta}`,
    '',
    `Hola, ${e.nombre}:`,
    '',
    e.titulo,
    e.intro,
    '',
    ...e.detalle.map(([k, v]) => `${k}: ${v}`),
    ...(e.total ? [`Total pagado: ${e.total}`] : []),
    ...(e.boton ? ['', `${e.boton.texto}: ${e.boton.url}`] : []),
    ...(e.notas?.length ? ['', 'Ten en cuenta:', ...e.notas.map((n) => `- ${n}`)] : []),
    '',
    e.motivo,
    `Ayuda: ${webUrl}/contacto`,
  ].join('\n');

  return { html, text };
}

/**
 * Correos de cuenta y soporte (verificación, contraseña, PQR, mensajes): se arman con la misma
 * plantilla de marca a partir de la plantilla y los datos guardados en la bandeja de salida.
 */
export function renderTransactionalEmail(
  template: string,
  subject: string,
  payload: Record<string, unknown>,
  webUrl: string,
): { html: string; text: string } {
  const str = (k: string) => (typeof payload[k] === 'string' ? (payload[k] as string) : '');
  const abs = (link: string) => (/^https?:\/\//.test(link) ? link : `${webUrl}${link}`);
  const base = { nombre: str('nombre') || 'viajero', detalle: [] as [string, string][], motivo: 'Recibes este correo porque tienes una cuenta o una solicitud en TravelCol.online.' };
  let e: SaleEmail;
  switch (template) {
    case 'EMAIL_VERIFICATION':
      e = { ...base, etiqueta: 'Confirma tu correo', titulo: 'Activa tu cuenta', intro: 'Toca el botón para confirmar tu correo. El enlace vence en 24 horas. Si no creaste una cuenta, ignora este mensaje.', boton: { texto: 'Confirmar mi correo', url: abs(str('link')) } };
      break;
    case 'PASSWORD_RESET':
      e = { ...base, etiqueta: 'Seguridad', titulo: 'Restablece tu contraseña', intro: 'Recibimos una solicitud para cambiar tu contraseña. El enlace vence pronto y solo sirve una vez. Si no fuiste tú, ignora este correo: tu contraseña sigue igual.', boton: { texto: 'Crear una contraseña nueva', url: abs(str('link')) } };
      break;
    case 'PQR_RECEIVED':
      e = { ...base, etiqueta: 'Solicitud recibida', titulo: `Radicado ${str('radicado')}`, intro: 'Recibimos tu petición, queja o reclamo. Guarda el número de radicado: te responderemos dentro de los plazos legales.', detalle: [['Radicado', str('radicado')]] };
      break;
    case 'PQR_RESPONSE':
      e = { ...base, etiqueta: 'Respuesta a tu solicitud', titulo: `Radicado ${str('radicado')}`, intro: str('response'), detalle: [['Radicado', str('radicado')]] };
      break;
    case 'business-message':
      e = { ...base, etiqueta: 'Mensaje nuevo', titulo: subject, intro: `Tienes un mensaje nuevo sobre ${str('business')}. Respóndelo desde tu cuenta.`, boton: { texto: 'Ver el mensaje', url: abs(str('link')) } };
      break;
    default:
      e = { ...base, etiqueta: 'TravelCol.online', titulo: subject, intro: str('mensaje') || subject, ...(str('link') ? { boton: { texto: 'Abrir', url: abs(str('link')) } } : {}) };
  }
  return renderSaleEmail(e, webUrl);
}
