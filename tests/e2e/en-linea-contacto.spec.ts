import { expect, test } from '@playwright/test';
import { DEMO, login } from './helpers';

test.describe('Negocios en línea', () => {
  test('la sección lista tiendas en línea con su dominio y el sello de dominio verificado', async ({ page }) => {
    await page.goto('/negocios-en-linea');
    await expect(page.getByRole('heading', { level: 1, name: 'Negocios en línea de la región' })).toBeVisible();
    const lista = page.getByTestId('lista-en-linea');
    await expect(lista.getByRole('link', { name: 'Café Sasaima en Casa (DEMO)' })).toBeVisible();
    await expect(lista.getByTestId('chip-en-linea').first()).toBeVisible();
    // Filtro "solo dominio verificado": el mercado de La Vega (sin verificar) desaparece.
    await expect(lista.getByText('Mercado Campesino La Vega a Domicilio (DEMO)')).toBeVisible();
    await page.goto('/negocios-en-linea?dominio=1');
    await expect(page.getByTestId('lista-en-linea').getByText('Mercado Campesino La Vega a Domicilio (DEMO)')).toHaveCount(0);

    await page.goto('/negocios/demo-cafe-sasaima-en-casa');
    await expect(page.getByTestId('sello-dominio').first()).toBeVisible();
    const visitar = page.getByTestId('visitar-tienda');
    await expect(visitar).toHaveAttribute('href', 'https://cafe-sasaima.example');
    await expect(visitar).toHaveAttribute('rel', /sponsored/);
    await expect(page.getByText('Cómo llegar')).toHaveCount(0);
  });

  test('el registro permite elegir "Vendo por internet" y pide el dominio', async ({ page }) => {
    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/cuenta/negocios/nuevo?enLinea=1');
    const tipo = page.getByTestId('tipo-negocio');
    await expect(tipo.getByRole('button', { name: /Vendo por internet/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Dirección de tu tienda en línea')).toBeVisible();
    await expect(page.getByLabel('Dirección', { exact: true })).toHaveCount(0);
    await tipo.getByRole('button', { name: /Tengo local/ }).click();
    await expect(page.getByLabel('Dirección', { exact: true })).toBeVisible();
  });
});

test.describe('Contacto y PQR', () => {
  test('radica una solicitud, muestra el plazo legal y la consulta por radicado', async ({ page }) => {
    await page.goto('/contacto');
    await expect(page.locator('svg path[d^="M0 200 L90 80"]')).toHaveCount(0); // sin montañas
    await page.getByLabel('Nombre completo').fill('Ana Pérez');
    await page.getByLabel('Correo electrónico').fill('ana.pqr@prueba.test');
    await page.getByLabel('Celular').fill('300 111 2233');
    await page.getByLabel('Asunto').fill('Consulta general');
    await page.getByLabel('Mensaje').fill('Quisiera saber cómo publicar mi tienda en línea en el directorio.');
    await page.getByRole('checkbox', { name: /Autorizo/ }).check();
    await page.getByRole('button', { name: 'Enviar solicitud' }).click();
    const ok = page.getByTestId('pqr-radicado');
    await expect(ok).toContainText('Recibimos tu solicitud');
    await expect(ok).toContainText(/a más tardar el \w+/);
    const radicado = (await ok.locator('.font-mono').innerText()).trim().split(/\s/)[0]!;
    expect(radicado).toMatch(/^PQR-/);

    await page.getByRole('textbox', { name: 'Radicado', exact: true }).fill(radicado);
    await page.getByLabel('Correo con el que radicaste').fill('ana.pqr@prueba.test');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByTestId('estado-radicado')).toContainText('Recibida');
    await expect(page.getByTestId('estado-radicado')).toContainText('Consulta general');
  });

  test('muestra errores en español, cuenta caracteres y prellena los datos con sesión', async ({ page }) => {
    await page.goto('/contacto');
    await page.getByRole('button', { name: 'Enviar solicitud' }).click();
    const errores = page.locator('.field-error');
    await expect(errores.first()).toBeVisible();
    await expect(page.getByText(/Too small|expected string|Invalid/)).toHaveCount(0);
    await page.getByLabel('Mensaje').fill('Hola');
    await expect(page.getByTestId('contador-mensaje')).toHaveText('4/20 caracteres mínimo');

    await login(page, DEMO.tourist.email, DEMO.tourist.password);
    await page.goto('/contacto');
    await expect(page.getByLabel('Correo electrónico')).toHaveValue(DEMO.tourist.email);
    await expect(page.getByLabel('Nombre completo')).not.toHaveValue('');
  });
});

test('el directorio filtra los comercios que venden en línea', async ({ page }) => {
  await page.goto('/negocios?enLinea=1');
  await expect(page.getByText(/venden en línea/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Café Sasaima en Casa (DEMO)' }).first()).toBeVisible();
  await expect(page.getByTestId('filtro-en-linea')).toBeChecked();
});
