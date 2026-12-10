import { AsyncLocalStorage } from 'node:async_hooks';
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * Textos de la API en inglés para quien usa la web en inglés (cookie tc_idioma=en).
 * El código sigue escribiendo los mensajes en español; aquí se traducen al responder
 * (errores), al crear notificaciones y al enviar correos. Lo que no está en el
 * diccionario se deja en español: nunca se inventa un texto.
 */
export type Idioma = 'es' | 'en';
export const COOKIE_IDIOMA = 'tc_idioma';
export const esIdioma = (v: unknown): v is Idioma => v === 'es' || v === 'en';

/** Idioma de la petición según la cookie que pone la web. */
export function idiomaDeCookies(cookies: Record<string, unknown> | undefined): Idioma {
  const v = cookies?.[COOKIE_IDIOMA];
  return v === 'en' ? 'en' : 'es';
}

const EXACTOS: Record<string, string> = {
  // Errores generales
  'Ocurrió un error inesperado. Inténtalo de nuevo.': 'An unexpected error occurred. Please try again.',
  'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.': 'Too many requests. Wait a moment and try again.',
  'El registro ya existe o entra en conflicto con otro.': 'The record already exists or conflicts with another one.',
  'Recurso no encontrado': 'Resource not found',
  'Datos inválidos': 'Invalid data',
  'Revisa los datos del formulario': 'Check the form details',
  // Errores de negocio
  'Adjunta al menos una foto': 'Attach at least one photo',
  'Adjunta un archivo': 'Attach a file',
  'Agrega al menos una fotografía antes de enviar a revisión': 'Add at least one photo before sending for review',
  'Archivo no encontrado': 'File not found',
  'Categoría inválida': 'Invalid category',
  'Categoría no válida': 'Invalid category',
  'Contraseña o código incorrectos': 'Incorrect password or code',
  'Conversación no encontrada': 'Conversation not found',
  'Correo o contraseña incorrectos': 'Incorrect email or password',
  'Cuenta bloqueada temporalmente por intentos fallidos. Inténtalo más tarde o recupera tu contraseña.': 'Account temporarily locked after failed attempts. Try later or reset your password.',
  'Cuenta bloqueada temporalmente por intentos fallidos. Inténtalo más tarde.': 'Account temporarily locked after failed attempts. Try later.',
  'Cuenta no encontrada': 'Account not found',
  'Cuota no encontrada': 'Invoice not found',
  'Cupo no encontrado': 'Slot not found',
  'Debes iniciar sesión': 'You must sign in',
  'Destino inválido': 'Invalid destination',
  'Destino no encontrado': 'Destination not found',
  'Destino no válido': 'Invalid destination',
  'Documento no encontrado': 'Document not found',
  'El PDF contiene elementos activos no permitidos': 'The PDF contains active elements that are not allowed',
  'El corte no puede ser una fecha futura': 'The cutoff can’t be a future date',
  'El costo de Wompi no puede superar lo que corresponde al hotel': 'Wompi’s fee can’t exceed the hotel’s share',
  'El código no es válido o el ingreso expiró. Vuelve a ingresar tu contraseña si es necesario.': 'The code is invalid or the sign-in expired. Enter your password again if needed.',
  'El código no es válido. Revisa la hora de tu teléfono e inténtalo de nuevo.': 'The code is invalid. Check your phone’s time and try again.',
  'El enlace no es válido o ya expiró. Solicita uno nuevo.': 'The link is invalid or has expired. Request a new one.',
  'El enlace ya fue utilizado.': 'The link has already been used.',
  'El evento ya está publicado': 'The event is already published',
  'El negocio aún no está aprobado': 'The business is not approved yet',
  'El negocio tiene cuotas pendientes: registra el pago para reactivarlo': 'The business has pending invoices: record the payment to reactivate it',
  'El negocio ya fue revisado': 'The business has already been reviewed',
  'El pago cambió en paralelo': 'The payment changed at the same time',
  'El pago de esta reserva ya se transfirió al hotel. Escríbenos desde Contacto para revisarla.': 'This booking’s payment was already transferred to the hotel. Write to us from Contact to review it.',
  'El personal de administración y soporte debe mantener el segundo factor activo': 'Admin and support staff must keep two-step verification on',
  'El proveedor no está aprobado': 'The provider is not approved',
  'El proveedor no está habilitado': 'The provider is not enabled',
  'El proveedor no ha registrado su número de RNT': 'The provider hasn’t registered its RNT number',
  'El proveedor no tiene el RNT verificado': 'The provider’s RNT is not verified',
  'El reembolso ya fue procesado': 'The refund has already been processed',
  'El rol de proveedor se otorga aprobando una solicitud': 'The provider role is granted by approving an application',
  'El segundo factor no está activo': 'Two-step verification is not on',
  'El segundo factor ya está activo': 'Two-step verification is already on',
  'El servicio está archivado': 'The service is archived',
  'El servicio no tiene fotografías': 'The service has no photos',
  'El tiempo para pagar esta reserva expiró. Crea una nueva reserva.': 'The time to pay for this booking expired. Create a new booking.',
  'El tiempo para pagar esta reserva terminó. Vuelve a buscar disponibilidad.': 'The time to pay for this booking ended. Search availability again.',
  'El usuario ya tiene otro rol': 'The user already has another role',
  'Elige un banco de la lista': 'Choose a bank from the list',
  'Escribe la dirección de tu tienda en línea con tu dominio (https://tudominio.com)': 'Enter your online store address with your domain (https://yourdomain.com)',
  'Escribe la dirección del local': 'Enter the shop address',
  'Escribe un mensaje': 'Write a message',
  'Ese dominio ya está registrado en TravelCol. Si es tuyo, escríbenos desde Contacto.': 'That domain is already registered on TravelCol. If it is yours, write to us from Contact.',
  'Esta Idempotency-Key ya se usó con otra petición. Genera una clave nueva.': 'This Idempotency-Key was already used with another request. Generate a new key.',
  'Esta cuota ya está pagada o anulada': 'This invoice is already paid or voided',
  'Esta experiencia no está disponible para reservas': 'This experience is not available for booking',
  'Esta reserva no está pendiente de pago': 'This booking is not awaiting payment',
  'Esta reserva no tiene un reembolso pendiente': 'This booking has no pending refund',
  'Esta reserva no tiene una liquidación pendiente': 'This booking has no pending payout',
  'Esta reserva ya no se puede cancelar': 'This booking can no longer be cancelled',
  'Esta reserva ya se liquidó al hotel. Escríbenos desde Contacto para revisarla.': 'This booking was already paid out to the hotel. Write to us from Contact to review it.',
  'Esta reserva ya tiene un pago aprobado': 'This booking already has an approved payment',
  'Esta sección no está disponible por ahora': 'This section is not available right now',
  'Esta transferencia ya se envió por Wompi o está cerrada': 'This transfer was already sent through Wompi or is closed',
  'Este documento ya fue revisado': 'This document has already been reviewed',
  'Este evento ya no está activo': 'This event is no longer active',
  'Este horario ya no admite reservas': 'This time slot no longer accepts bookings',
  'Este hospedaje aún no tiene su RNT verificado y no puede recibir reservas (Ley 2068 de 2020, art. 38).': 'This lodging’s RNT is not verified yet, so it can’t receive bookings (Law 2068 of 2020, art. 38).',
  'Este negocio no está registrado como negocio en línea': 'This business is not registered as an online business',
  'Este negocio no fue aprobado; registra uno nuevo con los datos corregidos': 'This business was not approved; register a new one with corrected details',
  'Este negocio no recibe más mensajes tuyos': 'This business no longer accepts messages from you',
  'Este negocio no tiene meses pagados para restar': 'This business has no paid months to remove',
  'Este reporte ya fue atendido': 'This report has already been handled',
  'Evento no encontrado': 'Event not found',
  'Experiencia no encontrada': 'Experience not found',
  'Firma de integridad no válida': 'Invalid integrity signature',
  'Firma no válida': 'Invalid signature',
  'Foto no encontrada': 'Photo not found',
  'Fotos no válidas': 'Invalid photos',
  'Habitación no disponible': 'Room not available',
  'Habitación no encontrada': 'Room not found',
  'Hay un pago en proceso para tu cuota; espera a que termine para cambiar el plazo': 'A payment for your invoice is in progress; wait for it to finish before changing the term',
  'Horario no encontrado': 'Time slot not found',
  'Hospedaje no disponible': 'Lodging not available',
  'Hospedaje no encontrado': 'Lodging not found',
  'Hospedaje no encontrado o no disponible': 'Lodging not found or not available',
  'Imagen no encontrada': 'Image not found',
  'La capacidad no puede ser menor que los cupos ya reservados': 'Capacity can’t be lower than the spots already booked',
  'La cuenta cambió mientras la revisabas. Vuelve a abrirla.': 'The account changed while you were reviewing it. Open it again.',
  'La cuota ya fue pagada o anulada': 'The invoice has already been paid or voided',
  'La estadía ya empezó; habla directamente con el hotel.': 'The stay has already started; talk directly with the hotel.',
  'La experiencia ya inició': 'The experience has already started',
  'La fecha de entrada ya pasó': 'The check-in date has passed',
  'La fecha debe ser futura': 'The date must be in the future',
  'La imagen está dañada o no se pudo procesar': 'The image is damaged or couldn’t be processed',
  'La liquidación no está en borrador': 'The payout is not a draft',
  'La petición original con esta Idempotency-Key aún se está procesando.': 'The original request with this Idempotency-Key is still being processed.',
  'La reserva cambió de estado; recarga la página': 'The booking changed status; reload the page',
  'La reserva cambió mientras cancelabas. Vuelve a intentarlo.': 'The booking changed while you were cancelling. Try again.',
  'La solicitud ya fue resuelta': 'The application has already been resolved',
  'La transacción no corresponde a este pago': 'The transaction doesn’t match this payment',
  'La transferencia cambió; vuelve a intentarlo': 'The transfer changed; try again',
  'Liquidación no encontrada': 'Payout not found',
  'Llave pública no válida': 'Invalid public key',
  'Llegaste al límite de conversaciones nuevas por hoy. Intenta mañana.': 'You reached today’s limit of new conversations. Try tomorrow.',
  'Los asientos cambiaron; inténtalo de nuevo': 'The entries changed; try again',
  'Los pagos no están configurados en este entorno (faltan llaves de Wompi Sandbox).': 'Payments are not configured in this environment (Wompi Sandbox keys are missing).',
  'Los pagos no están configurados en este entorno (faltan llaves de Wompi).': 'Payments are not configured in this environment (Wompi keys are missing).',
  'Negocio no encontrado': 'Business not found',
  'Negocio no encontrado o no disponible': 'Business not found or not available',
  'No encontramos un radicado con ese número y correo': 'We couldn’t find a request with that number and email',
  'No fue posible crear la cuenta con ese correo. Si ya tienes cuenta, inicia sesión o recupera tu contraseña.': 'We couldn’t create an account with that email. If you already have an account, sign in or reset your password.',
  'No hay cupos suficientes para este horario': 'There aren’t enough spots for this time slot',
  'No hay saldo positivo por liquidar en el periodo': 'There is no positive balance to pay out in the period',
  'No puedes cambiar el estado de tu propia cuenta': 'You can’t change your own account status',
  'No puedes cambiar noches pasadas': 'You can’t change past nights',
  'No puedes cambiar tu propio rol': 'You can’t change your own role',
  'No puedes escribirle a tu propio negocio': 'You can’t message your own business',
  'No puedes reportar tu propio negocio': 'You can’t report your own business',
  'No puedes reseñar tu propia experiencia': 'You can’t review your own experience',
  'No puedes reseñar tu propio negocio': 'You can’t review your own business',
  'No se puede aprobar un hospedaje sin RNT activo (Ley 2068 de 2020, art. 38)': 'A lodging can’t be approved without an active RNT (Law 2068 of 2020, art. 38)',
  'No tienes permiso para esta acción': 'You don’t have permission for this action',
  'Orden no válida': 'Invalid order',
  'Pago no encontrado': 'Payment not found',
  'Pagos no configurados': 'Payments not configured',
  'Para retirar a un proveedor, suspende su perfil de proveedor': 'To remove a provider, suspend their provider profile',
  'PayPal no devolvió el enlace de pago': 'PayPal didn’t return the payment link',
  'PayPal no está configurado en este entorno (faltan PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET).': 'PayPal is not configured in this environment (PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are missing).',
  'PayPal no respondió. Intenta de nuevo o paga en pesos con Wompi.': 'PayPal didn’t respond. Try again or pay in pesos with Wompi.',
  'Perfil de proveedor no encontrado': 'Provider profile not found',
  'Plan no válido': 'Invalid plan',
  'Primero aprueba el negocio': 'Approve the business first',
  'Primero completa tu perfil de proveedor': 'Complete your provider profile first',
  'Primero genera el código QR': 'Generate the QR code first',
  'Proveedor no encontrado': 'Provider not found',
  'Radicado no encontrado': 'Request not found',
  'Reembolso no encontrado': 'Refund not found',
  'Reporte no encontrado': 'Report not found',
  'Reserva no encontrada': 'Booking not found',
  'Reseña no encontrada': 'Review not found',
  'Servicio no encontrado': 'Service not found',
  'Solicitud no encontrada': 'Application not found',
  'Solo los hoteles y hospedajes pueden publicar habitaciones': 'Only hotels and lodgings can publish rooms',
  'Solo puedes ajustar hasta un año adelante': 'You can only adjust up to one year ahead',
  'Solo puedes reseñar experiencias ya realizadas': 'You can only review experiences that already took place',
  'Solo se anula una cuota pendiente o vencida': 'Only a pending or overdue invoice can be voided',
  'Solo se desactiva un negocio publicado': 'Only a published business can be deactivated',
  'Solo se publican servicios en revisión': 'Only services in review can be published',
  'Solo se puede reservar hasta un año adelante': 'You can only book up to one year ahead',
  'Solo se pueden anular liquidaciones en borrador': 'Only draft payouts can be voided',
  'Solo se pueden enviar a revisión servicios en borrador o rechazados': 'Only draft or rejected services can be sent for review',
  'Solo se reactiva un negocio desactivado': 'Only a deactivated business can be reactivated',
  'Solo se reintentan transferencias fallidas': 'Only failed transfers can be retried',
  'Token CSRF inválido o ausente. Recarga la página e inténtalo de nuevo.': 'Invalid or missing CSRF token. Reload the page and try again.',
  'Transferencia no encontrada': 'Transfer not found',
  'Tu cuenta está suspendida. Escríbenos desde la página de contacto.': 'Your account is suspended. Write to us from the contact page.',
  'Tu cuenta no tiene un perfil de proveedor aprobado': 'Your account doesn’t have an approved provider profile',
  'Tu cuenta ya tiene un rol distinto a turista': 'Your account already has a role other than traveler',
  'Tu perfil de proveedor no está habilitado (en revisión o suspendido)': 'Your provider profile is not enabled (in review or suspended)',
  'URL de regreso no válida': 'Invalid return URL',
  'Usuario no encontrado': 'User not found',
  'Verifica tu correo antes de enviar la solicitud': 'Verify your email before sending the application',
  'Verifica tu correo antes de registrar un negocio': 'Verify your email before registering a business',
  'Verifica tu correo para enviar reportes': 'Verify your email to send reports',
  'Verifica tu correo para escribir a los negocios': 'Verify your email to message businesses',
  'Verifica tu correo para publicar reseñas': 'Verify your email to post reviews',
  'Verifica tu correo para reservar': 'Verify your email to book',
  'Ya existe un perfil de proveedor para este usuario o NIT': 'A provider profile already exists for this user or tax ID',
  'Ya existe un proveedor registrado con ese NIT/cédula': 'A provider is already registered with that tax ID / national ID',
  'Ya reseñaste esta reserva': 'You already reviewed this booking',
  'Ya reseñaste este negocio': 'You already reviewed this business',
  'Ya tienes documentos en revisión. Espera la respuesta antes de subir más.': 'You already have documents in review. Wait for the answer before uploading more.',
  'Ya tienes un reporte abierto sobre este negocio. Lo estamos revisando.': 'You already have an open report about this business. We are reviewing it.',
  'Ya tienes una solicitud en revisión': 'You already have an application in review',
};

/** Mensajes con datos variables: [patrón en español, cómo queda en inglés]. */
const PATRONES: Array<[RegExp, (...m: string[]) => string]> = [
  [/^Máximo (\d+) fotografías por servicio$/, (_, n) => `Up to ${n} photos per service`],
  [/^Máximo (\d+) fotos por reseña$/, (_, n) => `Up to ${n} photos per review`],
  [/^Máximo (\d+) tipos de habitación$/, (_, n) => `Up to ${n} room types`],
  [/^Máximo (\d+) fotos por envío$/, (_, n) => `Up to ${n} photos per upload`],
  [/^Esta habitación admite hasta (\d+) huéspedes$/, (_, n) => `This room fits up to ${n} guests`],
  [/^No hay disponibilidad la noche del (.+)$/, (_, d) => `No availability on the night of ${d}`],
  [/^Puedes registrar hasta (\d+) negocios por cuenta$/, (_, n) => `You can register up to ${n} businesses per account`],
  [/^Cada negocio puede tener hasta (\d+) fotos$/, (_, n) => `Each business can have up to ${n} photos`],
  [/^Cada habitación puede tener hasta (\d+) fotos$/, (_, n) => `Each room can have up to ${n} photos`],
  [/^Tienes (\d+) eventos en revisión\. Espera a que los revisemos para enviar más\.$/, (_, n) => `You have ${n} events in review. Wait for us to review them before sending more.`],
  [/^El archivo supera el máximo de (.+) MB$/, (_, n) => `The file exceeds the ${n} MB limit`],
];

/** Traduce un texto de la API al inglés si está en el diccionario; si no, lo deja igual. */
export function aIngles(texto: string): string {
  const exacto = EXACTOS[texto];
  if (exacto) return exacto;
  for (const [re, fn] of PATRONES) {
    const m = re.exec(texto);
    if (m) return fn(...m);
  }
  return texto;
}

/** Atajo: traduce solo cuando el idioma es inglés. */
export const enIdioma = (idioma: Idioma, texto: string) => (idioma === 'en' ? aIngles(texto) : texto);

/** Registra traducciones adicionales (notificaciones y correos las agregan desde su módulo). */
export function registrarTextos(exactos: Record<string, string>, patrones: Array<[RegExp, (...m: string[]) => string]> = []) {
  Object.assign(EXACTOS, exactos);
  PATRONES.push(...patrones);
}

// ------------------------------------------------------------------ Idioma de la petición en curso

const contexto = new AsyncLocalStorage<Idioma>();

/** Idioma de quien hizo la petición en curso (cookie tc_idioma), o null fuera de una petición. */
export const idiomaPeticion = (): Idioma | null => contexto.getStore() ?? null;

/** Guarda el idioma de la petición para que los servicios lo usen sin recibir el request. */
@Injectable()
export class IdiomaInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<{ cookies?: Record<string, unknown> }>();
    const idioma = idiomaDeCookies(req?.cookies);
    return new Observable((sub) => contexto.run(idioma, () => next.handle().subscribe(sub)));
  }
}
