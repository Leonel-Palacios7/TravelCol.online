import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBps, refundPercentFor, registerSchema, colombianPhone, toCents, businessCreateSchema, businessUpdateSchema, invoicePaySchema , responseTimeLabel, reportCreateSchema, verificationReviewSchema } from './index';

test('applyBps redondea a peso entero sin flotantes', () => {
  assert.equal(applyBps(150_000, 1200), 18_000);
  assert.equal(applyBps(99_999, 1250), 12_500);
  assert.equal(applyBps(1, 5000), 1);
  assert.throws(() => applyBps(10.5, 100));
});

test('toCents convierte pesos a centavos', () => {
  assert.equal(toCents(85_000), 8_500_000);
  assert.throws(() => toCents(-1));
});

test('política MODERATE: 100/50/0', () => {
  assert.equal(refundPercentFor('MODERATE', 80), 100);
  assert.equal(refundPercentFor('MODERATE', 30), 50);
  assert.equal(refundPercentFor('MODERATE', 2), 0);
  assert.equal(refundPercentFor('STRICT', 200), 50);
  assert.equal(refundPercentFor('FLEXIBLE', 23.9), 0);
});

test('registro rechaza campos extra como role (no elevación de privilegios)', () => {
  const r = registerSchema.safeParse({
    fullName: 'Ana Pérez',
    email: 'ANA@example.com',
    password: 'clave-segura-123',
    acceptTerms: true,
    role: 'ADMIN',
  });
  assert.equal(r.success, false);
});

test('teléfono colombiano', () => {
  assert.equal(colombianPhone.parse('+57 300 123 4567'), '+573001234567');
  assert.equal(colombianPhone.safeParse('12345').success, false);
});

const negocio = {
  name: 'Droguería La Esquina',
  categoryId: '6f1c1a52-6d1e-4a4b-9a43-2b6c3b0e7a10',
  destinationId: '0b6c5a2e-8f6d-4b4f-8d0e-7a1c9d2e3f40',
  planId: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
  description: 'Medicamentos, cuidado personal y domicilios en el barrio desde hace 15 años.',
  address: 'Calle 5 # 4-20',
  phone: '310 555 1234',
  acceptTerms: true,
};

test('negocio: registro válido normaliza teléfono y omite opcionales vacíos', () => {
  const r = businessCreateSchema.parse({ ...negocio, whatsapp: '', website: '' });
  assert.equal(r.phone, '3105551234');
  assert.equal(r.whatsapp, undefined);
  assert.equal(r.website, undefined);
});

test('negocio: exige aceptar la suscripción y rechaza campos de estado o pago', () => {
  assert.equal(businessCreateSchema.safeParse({ ...negocio, acceptTerms: false }).success, false);
  assert.equal(businessUpdateSchema.safeParse({ status: 'ACTIVE' }).success, false);
  assert.equal(businessUpdateSchema.safeParse({ paidThrough: '2030-01-01' }).success, false);
});

test('negocio: el sitio web debe ser https', () => {
  assert.equal(businessCreateSchema.safeParse({ ...negocio, website: 'http://ejemplo.com' }).success, false);
  assert.equal(businessCreateSchema.safeParse({ ...negocio, website: 'javascript:alert(1)' }).success, false);
  assert.equal(businessCreateSchema.safeParse({ ...negocio, website: 'https://ejemplo.com' }).success, true);
});

test('pago de cuota: medio permitido y referencia obligatoria', () => {
  assert.equal(invoicePaySchema.safeParse({ method: 'TRANSFERENCIA', reference: 'TRX-123' }).success, true);
  assert.equal(invoicePaySchema.safeParse({ method: 'BITCOIN', reference: 'x-1' }).success, false);
  assert.equal(invoicePaySchema.safeParse({ method: 'EFECTIVO' }).success, false);
});

// ---------- Horario estructurado ----------
import { isOpenAt, openStatus, hoursTable, type WeeklyHours } from './hours';
import { weeklyHoursSchema } from './hours-schema';

/** Fecha en hora de Colombia (UTC−5): 2026-12-07 es lunes. */
const co = (dia: number, hhmm: string) => new Date(`2026-12-${String(dia).padStart(2, '0')}T${hhmm}:00-05:00`);
const lunesASabado: WeeklyHours = [1, 2, 3, 4, 5, 6].map((day) => ({ day, open: '07:00', close: '20:00' }));

test('horario: abierto dentro de la franja y cerrado fuera de ella', () => {
  assert.equal(isOpenAt(lunesASabado, co(7, '07:00')), true);
  assert.equal(isOpenAt(lunesASabado, co(7, '19:59')), true);
  assert.equal(isOpenAt(lunesASabado, co(7, '20:00')), false);
  assert.equal(isOpenAt(lunesASabado, co(6, '12:00')), false); // domingo
});

test('horario: franja que cruza la medianoche (y la del sábado al domingo)', () => {
  const bar: WeeklyHours = [{ day: 6, open: '18:00', close: '02:00' }];
  assert.equal(isOpenAt(bar, co(12, '23:30')), true); // sábado
  assert.equal(isOpenAt(bar, co(13, '01:30')), true); // domingo de madrugada
  assert.equal(isOpenAt(bar, co(13, '02:00')), false);
});

test('horario: textos de estado con la próxima apertura o cierre', () => {
  assert.equal(openStatus(lunesASabado, co(7, '10:00'))!.label, 'Abierto · cierra a las 8:00 p. m.');
  assert.equal(openStatus(lunesASabado, co(7, '21:00'))!.label, 'Cerrado · abre mañana a las 7:00 a. m.');
  assert.equal(openStatus(lunesASabado, co(7, '06:00'))!.label, 'Cerrado · abre hoy a las 7:00 a. m.');
  assert.equal(openStatus(lunesASabado, co(12, '21:00'))!.label, 'Cerrado · abre el lunes a las 7:00 a. m.');
  assert.equal(openStatus([], co(7, '10:00')), null);
  const siempre: WeeklyHours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: '00:00', close: '23:59' }));
  assert.equal(openStatus(siempre, co(7, '03:00'))!.open, true);
});

test('horario: tabla de lunes a domingo y validación', () => {
  const t = hoursTable(lunesASabado);
  assert.equal(t[0]!.name, 'Lunes');
  assert.equal(t[0]!.text, '7:00 a. m. – 8:00 p. m.');
  assert.equal(t[6]!.text, 'Cerrado');
  assert.equal(weeklyHoursSchema.safeParse([{ day: 1, open: '7:00', close: '20:00' }]).success, false);
  assert.equal(weeklyHoursSchema.safeParse([{ day: 1, open: '08:00', close: '08:00' }]).success, false);
});

test('horario: 00:00–23:59 todos los días cuenta como 24 horas', () => {
  const h = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: '00:00', close: '23:59' }));
  const t = new Date('2026-12-09T04:59:30Z'); // 23:59:30 del martes en Colombia
  assert.equal(isOpenAt(h, t), true);
  assert.equal(openStatus(h, t)?.label, 'Abierto las 24 horas');
});

import { staySearchSchema, calendarUpdateSchema } from './lodging';
import { stayNights, todayInBogota, addDays } from './dates';
test('hospedaje: noches de una estadía, límites y día de hoy en Colombia', () => {
  assert.deepEqual(stayNights('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01']);
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(staySearchSchema.safeParse({ checkIn: '2026-12-10', checkOut: '2026-12-10', guests: 2 }).success, false);
  assert.equal(staySearchSchema.safeParse({ checkIn: '2026-12-10', checkOut: '2027-01-20', guests: 2 }).success, false);
  assert.equal(staySearchSchema.safeParse({ checkIn: '2026-02-30', checkOut: '2026-03-02', guests: 2 }).success, false);
  assert.equal(staySearchSchema.safeParse({ checkIn: '2026-12-10', checkOut: '2026-12-12', guests: '2' }).success, true);
  // 11:30 p. m. del 7-dic en Colombia = 04:30 UTC del 8-dic.
  assert.equal(todayInBogota(new Date('2026-12-08T04:30:00Z')), '2026-12-07');
  assert.equal(calendarUpdateSchema.safeParse({ from: '2026-12-10', to: '2026-12-12' }).success, false);
  assert.equal(calendarUpdateSchema.safeParse({ from: '2026-12-10', to: '2026-12-12', closed: true }).success, true);
});

test('etiqueta de tiempo de respuesta', () => {
  assert.equal(responseTimeLabel(null), null);
  assert.equal(responseTimeLabel(30), 'Suele responder en menos de una hora');
  assert.equal(responseTimeLabel(180), 'Suele responder en pocas horas');
  assert.equal(responseTimeLabel(600), 'Suele responder en el día');
  assert.equal(responseTimeLabel(3000), 'Puede tardar más de un día en responder');
});

test('reporte exige detalle y motivo válido', () => {
  assert.equal(reportCreateSchema.safeParse({ reason: 'FRAUD', details: 'corto' }).success, false);
  assert.equal(reportCreateSchema.safeParse({ reason: 'FRAUD', details: 'Pidió pago por adelantado a otra cuenta' }).success, true);
  assert.equal(verificationReviewSchema.safeParse({ decision: 'REJECTED' }).success, false);
});

import { promoSetSchema } from './offers';
import { activePromoPercent, discounted, promoEndInstant } from './promo';

test('ofertas: vigencia, precio con descuento y validación', () => {
  const now = new Date('2026-12-08T15:00:00Z');
  assert.equal(activePromoPercent({ promoPercent: 20, promoEndsAt: '2026-12-09T00:00:00Z' }, now), 20);
  assert.equal(activePromoPercent({ promoPercent: 20, promoEndsAt: '2026-12-08T14:59:59Z' }, now), 0);
  assert.equal(activePromoPercent({ promoPercent: null, promoEndsAt: null }, now), 0);
  assert.equal(discounted(65_000, 20), 52_000);
  assert.equal(discounted(99_990, 15), 84_992);
  assert.equal(discounted(50_000, 0), 50_000);
  assert.equal(promoEndInstant('2026-12-31').toISOString(), '2027-01-01T04:59:59.999Z');
  assert.equal(promoSetSchema.safeParse({ percent: 4, endsOn: '2099-01-01' }).success, false);
  assert.equal(promoSetSchema.safeParse({ percent: 71, endsOn: '2099-01-01' }).success, false);
  assert.equal(promoSetSchema.safeParse({ percent: 20, endsOn: '2000-01-01' }).success, false);
});

test('pago a terceros: cuenta válida, Nequi exige celular y el plazo de reembolso cierra según la política', async () => {
  const { payoutAccountSchema, refundWindowClosesAt } = await import('./index.js');
  const base = { method: 'BANK', bankId: 'b1', bankName: 'Bancolombia', accountType: 'AHORROS', accountNumber: '001-122 33', holderName: 'Ana Pérez', legalIdType: 'CC', legalId: '1.020.304', email: 'a@b.co' };
  const ok = payoutAccountSchema.safeParse(base);
  assert.equal(ok.success, true);
  assert.equal(ok.success && ok.data.accountNumber, '00112233');
  assert.equal(payoutAccountSchema.safeParse({ ...base, method: 'NEQUI', accountNumber: '00112233' }).success, false);
  assert.equal(payoutAccountSchema.safeParse({ ...base, method: 'NEQUI', accountNumber: '310 555 1234' }).success, true);
  assert.equal(payoutAccountSchema.safeParse({ ...base, accountNumber: '12ab' }).success, false);
  assert.equal(payoutAccountSchema.safeParse({ ...base, extra: 1 }).success, false);
  const start = new Date('2027-01-10T15:00:00-05:00');
  assert.equal(refundWindowClosesAt('FLEXIBLE', start).toISOString(), '2027-01-09T20:00:00.000Z');
  assert.equal(refundWindowClosesAt('MODERATE', start).toISOString(), '2027-01-09T20:00:00.000Z');
  assert.equal(refundWindowClosesAt('STRICT', start).toISOString(), '2027-01-03T20:00:00.000Z');
});

test('festivos de Colombia 2026 (Ley Emiliani y Pascua)', async () => {
  const { festivosColombia, sumarDiasHabiles } = await import('./festivos.js');
  const f = [...festivosColombia(2026)].sort();
  assert.deepEqual(f, [
    '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-18', '2026-06-08',
    '2026-06-15', '2026-06-29', '2026-07-20', '2026-08-07', '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16',
    '2026-12-08', '2026-12-25',
  ]);
  // Radicado el miércoles 2 de diciembre de 2026 a mediodía: 15 días hábiles, saltando el 8 (festivo) → 24 de diciembre.
  assert.equal(sumarDiasHabiles(new Date('2026-12-02T17:00:00Z'), 15), '2026-12-24');
  // Radicado un viernes a las 11 p. m. de Colombia (sábado en UTC) cuenta desde el viernes.
  assert.equal(sumarDiasHabiles(new Date('2026-12-05T04:00:00Z'), 1), '2026-12-07');
});

test('zodEnEspanol: mensajes de validación en español', async () => {
  const { z } = await import('zod');
  const { zodEnEspanol } = await import('./zod-es.js');
  zodEnEspanol();
  const r = z.object({ nombre: z.string().min(3), correo: z.email() }).safeParse({ nombre: 'a', correo: 'x' });
  assert.ok(!r.success);
  assert.equal(r.error.issues[0]!.message, 'Escribe al menos 3 caracteres');
  assert.match(r.error.issues[1]!.message, /correo válido/);
  const sinCampo = z.object({ n: z.string() }).safeParse({});
  assert.equal(sinCampo.error!.issues[0]!.message, 'Este campo es obligatorio');
});

import { esSemanaDeTemporada, lunesDe, semanasDeTemporada } from './fiestas';
import { extraCreateSchema, extraPrecio } from './extras';
test('vitrinas: solo semanas de temporada (fiestas, fechas especiales o festivos) y precio por semana', () => {
  assert.equal(lunesDe('2027-01-24'), '2027-01-18'); // domingo → lunes anterior
  const villeta = semanasDeTemporada('villeta', '2027-01-12', '2027-02-28').map((s) => s.inicio);
  assert.deepEqual(villeta, ['2027-01-11', '2027-01-18', '2027-01-25']); // puente de Reyes y Festival de la Panela
  assert.equal(esSemanaDeTemporada('villeta', '2027-02-01'), false);
  assert.equal(esSemanaDeTemporada('sasaima', '2027-01-18'), false); // la Panela es de Villeta
  assert.equal(esSemanaDeTemporada('villeta', '2027-01-19'), false); // no es lunes
  assert.equal(extraPrecio('VITRINA_INICIO', 2), 120_000);
  assert.equal(extraPrecio('EVENTO_DESTACADO', 3), 20_000);
  assert.equal(extraCreateSchema.safeParse({ type: 'VITRINA_CALENDARIO', businessId: '6f1c1c1e-1c1c-4c1c-8c1c-1c1c1c1c1c1c', weekStart: '2027-01-18' }).success, true);
});
