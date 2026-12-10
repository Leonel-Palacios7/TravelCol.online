import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';

const codigo = (secret: string, offset = 0) =>
  new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30 }).generate({ timestamp: Date.now() + offset * 30_000 });

test.describe('Verificación en dos pasos', () => {
  test('un turista la activa desde Seguridad y luego ingresa con el código', async ({ page, context }) => {
    const email = `mfa-${randomUUID().slice(0, 8)}@prueba.test`;
    // Clave generada en cada ejecución (no es un secreto real).
    const password = `Clave-${randomUUID().slice(0, 8)}-E2e9`;
    await page.goto('/registro');
    await page.getByLabel('Nombre completo').fill('Turista MFA');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Celular').fill('3105551234');
    await page.getByLabel('Contraseña').fill(password);
    await page.getByLabel(/Acepto los/).check();
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
    // Tras registrarse se llega al inicio; Seguridad está en la cuenta.
    await page.waitForURL((u) => u.pathname === '/');
    await page.goto('/cuenta/seguridad');
    await page.getByRole('button', { name: 'Activar verificación en dos pasos' }).click();
    await expect(page.getByAltText('Código QR para la app autenticadora')).toBeVisible();
    const secreto = (await page.getByTestId('mfa-secreto').textContent())!.trim();
    await page.getByLabel('Código de 6 dígitos').fill(codigo(secreto));
    await page.getByRole('button', { name: 'Confirmar y activar' }).click();
    await expect(page.getByTestId('codigos-recuperacion').locator('li')).toHaveCount(10);
    await page.getByRole('button', { name: 'Ya los guardé' }).click();
    await expect(page.getByText('La verificación en dos pasos está activa.')).toBeVisible();

    // Nuevo ingreso: la contraseña sola ya no basta.
    await context.clearCookies();
    await page.goto('/ingresar');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Contraseña').fill(password);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await page.getByLabel('Código de verificación').fill(codigo(secreto, 1));
    await page.getByRole('button', { name: 'Verificar' }).click();
    await page.waitForURL(/\/cuenta/);
    expect((await context.cookies()).some((c) => c.name === 'tc_session')).toBe(true);
  });
});
