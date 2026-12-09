import { expect, test } from '@playwright/test';
import { DEMO, dbQuery, login, logout } from './helpers';

const OWNER = { email: 'negocios.demo@travelcol.local', password: 'Demo-TravelCol-2026' };

test.describe('Pago directo al negocio (Wompi Pagos a terceros)', () => {
  test('el dueño registra su Nequi, ve solo los últimos dígitos y la administración la verifica', async ({ page }) => {
    const [b] = await dbQuery<{ id: string }>(`SELECT id FROM businesses WHERE slug = 'demo-licorera-la-cosecha'`);
    await login(page, OWNER.email, OWNER.password);
    await page.goto(`/cuenta/negocios/${b!.id}`);
    const caja = page.getByTestId('cuenta-de-pagos');
    await caja.scrollIntoViewIfNeeded();
    await expect(caja.getByRole('heading', { name: 'Dónde recibir mis pagos' })).toBeVisible();
    await caja.getByText('Nequi', { exact: true }).click();
    await caja.getByLabel('Celular registrado en Nequi').fill('12345');
    await caja.getByLabel('Titular de la cuenta').fill('Comerciante Demostración');
    await caja.getByLabel('Número', { exact: true }).fill('1020304050');
    await caja.getByLabel('Correo para avisos de pago').fill('pagos@licorera.test');
    await caja.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(caja.getByText('Para Nequi o Daviplata escribe el celular de 10 dígitos')).toBeVisible();

    await caja.getByLabel('Celular registrado en Nequi').fill('310 555 9876');
    await caja.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(caja.getByText(/Guardamos tu cuenta/)).toBeVisible();
    await expect(caja.getByText(/Nequi · Billetera \*\*\*\*9876/)).toBeVisible();
    await expect(caja.getByText('En revisión')).toBeVisible();
    await expect(caja).not.toContainText('3105559876');

    await logout(page);
    await login(page, DEMO.admin.email, DEMO.admin.password);
    await page.goto('/admin/pagos-a-terceros');
    const tarjeta = page.getByTestId('cuentas-por-revisar').locator('article', { hasText: '****9876' });
    await expect(tarjeta).toContainText('CC 1020304050');
    await tarjeta.getByRole('button', { name: 'Verificar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verificar' }).click();
    await expect(page.getByTestId('cuentas-por-revisar').locator('article', { hasText: '****9876' })).toHaveCount(0);
    const [a] = await dbQuery<{ status: string }>(`SELECT status FROM payout_accounts WHERE business_id = $1`, [b!.id]);
    expect(a!.status).toBe('VERIFIED');
  });
});
