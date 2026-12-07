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
