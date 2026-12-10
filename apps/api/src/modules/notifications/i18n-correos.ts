/** Asuntos y textos de correos en inglés (se aplican en queueEmail cuando el destinatario usa inglés). */
import { registrarTextos } from '../../common/i18n-en';
import { LABELS, LABELS_EN } from '@travelcol/contracts';

const tiposPqr = Object.fromEntries(
  Object.entries(LABELS.pqrType).map(([k, es]) => [es, (LABELS_EN.pqrType as Record<string, string>)[k] ?? es]),
);

registrarTextos(
  {
    ...tiposPqr,
    'Restablece tu contraseña de TravelCol': 'Reset your TravelCol password',
    'Confirma tu correo en TravelCol': 'Confirm your email on TravelCol',
    'Cambió la cuenta donde recibes tus pagos': 'The account where you receive your payouts changed',
    'Si no fuiste tú, cambia tu contraseña y escríbenos desde Contacto de inmediato.': 'If this was not you, change your password and contact us right away.',
  },
  [
    [/^Respuesta a tu radicado (\S+)$/, (_, r) => `Reply to your request ${r}`],
    [/^Recibimos tu solicitud (\S+)$/, (_, r) => `We received your request ${r}`],
    [/^(.+) te respondió en TravelCol$/, (_, n) => `${n} replied to you on TravelCol`],
    [/^Tienes un mensaje nuevo para (.+)$/, (_, n) => `You have a new message for ${n}`],
    [/^¡Reserva confirmada! (.+)$/s, (_, r) => `Booking confirmed! ${r}`],
    [/^¡Tu hospedaje está confirmado! (.+)$/s, (_, r) => `Your stay is confirmed! ${r}`],
    [/^Pago recibido: plan (.+) de (.+) · (\S+)$/, (_, p, n, c) => `Payment received: ${p} plan for ${n} · ${c}`],
  ],
);
