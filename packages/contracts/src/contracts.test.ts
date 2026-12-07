import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBps, refundPercentFor, registerSchema, colombianPhone, toCents, businessCreateSchema, businessUpdateSchema, invoicePaySchema } from './index';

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

// ---------- Horarios de negocios ----------
import { estadoHorario, formatoHora, resumenHorario, weeklyHoursSchema } from './index';

const semana = [0, 1, 2, 3, 4].map((d) => ({ d, abre: '07:00', cierra: '20:00' })).concat([{ d: 5, abre: '08:00', cierra: '13:00' }]);
// 2026-12-07 es lunes. 15:00 UTC = 10:00 a. m. en Colombia.
const lunes10am = new Date('2026-12-07T15:00:00Z');

test('formatoHora usa el formato colombiano', () => {
  assert.equal(formatoHora('07:00'), '7 a. m.');
  assert.equal(formatoHora('13:30'), '1:30 p. m.');
  assert.equal(formatoHora('12:00'), '12 p. m.');
  assert.equal(formatoHora('24:00'), '12 a. m.');
});

test('estadoHorario calcula abierto/cerrado en hora de Colombia', () => {
  assert.deepEqual(estadoHorario(semana, lunes10am), { abierto: true, cierraPronto: false, texto: 'Abierto · cierra a las 8 p. m.' });
  // Lunes 9:30 p. m. en Colombia → abre mañana.
  assert.equal(estadoHorario(semana, new Date('2026-12-08T02:30:00Z'))?.texto, 'Cerrado · abre mañana a las 7 a. m.');
  // Sábado 2 p. m. → abre el lunes (domingo cerrado).
  assert.equal(estadoHorario(semana, new Date('2026-12-12T19:00:00Z'))?.texto, 'Cerrado · abre el lunes a las 7 a. m.');
  // Lunes 7:30 p. m. → cierra pronto.
  assert.equal((estadoHorario(semana, new Date('2026-12-08T00:30:00Z')) as { cierraPronto: boolean }).cierraPronto, true);
  assert.equal(estadoHorario([], lunes10am), null);
});

test('resumenHorario agrupa días seguidos', () => {
  assert.deepEqual(resumenHorario(semana), [
    { dias: 'Lun–Vie', texto: '7 a. m.–8 p. m.' },
    { dias: 'Sáb', texto: '8 a. m.–1 p. m.' },
    { dias: 'Dom', texto: 'Cerrado' },
  ]);
});

test('weeklyHoursSchema rechaza horarios inválidos o cruzados', () => {
  assert.equal(weeklyHoursSchema.safeParse(semana).success, true);
  assert.equal(weeklyHoursSchema.safeParse([{ d: 0, abre: '20:00', cierra: '07:00' }]).success, false);
  assert.equal(weeklyHoursSchema.safeParse([{ d: 0, abre: '07:00', cierra: '13:00' }, { d: 0, abre: '12:00', cierra: '18:00' }]).success, false);
  assert.equal(weeklyHoursSchema.safeParse([{ d: 7, abre: '07:00', cierra: '13:00' }]).success, false);
  assert.equal(weeklyHoursSchema.safeParse([{ d: 0, abre: '7:00', cierra: '13:00' }]).success, false);
});

test('horario de 24 horas', () => {
  const siempre = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ d, abre: '00:00', cierra: '24:00' }));
  assert.equal(estadoHorario(siempre, lunes10am)?.texto, 'Abierto las 24 horas');
  assert.deepEqual(resumenHorario(siempre), [{ dias: 'Lun–Dom', texto: '24 horas' }]);
});
