import { expect, test } from '@playwright/test';
import { DEMO, login } from './helpers';

/**
 * Ofertas, planes, legal y páginas locales: lo que ve el viajero y lo que configura el anfitrión.
 */
test.describe('Ofertas y descuentos', () => {
  test('el inicio muestra ofertas y /ofertas lista experiencias y hospedajes con precio antes y fecha de fin', async ({ page }) => {
    await page.goto('/');
    const seccion = page.locator('section[aria-labelledby="ofertas"]');
    await expect(seccion.getByRole('heading', { name: 'Ofertas de la semana' })).toBeVisible();
    await expect(seccion.getByTestId('insignia-oferta').first()).toBeVisible();

    await page.goto('/ofertas');
    await expect(page.getByRole('heading', { level: 1, name: 'Ofertas para tu próximo plan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Experiencias en oferta' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Hospedajes en oferta' })).toBeVisible();
    const tarjeta = page.getByTestId('tarjeta-experiencia').filter({ hasText: 'Ruta del trapiche panelero' });
    await expect(tarjeta).toContainText('-20 %');
    await expect(tarjeta).toContainText(/Hasta \d{1,2} de [a-z]{3}/);
    await expect(tarjeta.locator('s')).toContainText('48.000');
    await expect(tarjeta).toContainText('38.400');
    await expect(page.getByTestId('oferta-hospedaje').first()).toContainText(/la noche/);

    // Filtro por tipo y municipio.
    await page.getByRole('navigation', { name: 'Tipo de oferta' }).getByRole('link', { name: 'Hospedaje' }).click();
    await expect(page).toHaveURL(/tipo=hospedaje/);
    await expect(page.getByRole('heading', { name: 'Experiencias en oferta' })).toHaveCount(0);
  });

  test('la ficha de la experiencia en oferta muestra la vigencia y cobra el precio con descuento', async ({ page }) => {
    await page.goto('/experiencias/demo-ruta-del-trapiche-panelero');
    await expect(page.getByTestId('vigencia-oferta')).toContainText('El descuento se aplica al reservar');
    await expect(page.locator('form[aria-labelledby="reserva-titulo"]')).toContainText('38.400');
  });

  test('el anfitrión activa, ve y termina una oferta desde su panel', async ({ page }) => {
    await login(page, DEMO.provider.email, DEMO.provider.password);
    await page.goto('/proveedor/servicios');
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: /Caminata guiada al Salto de los Micos/ }).first().click();
    const editor = page.getByTestId('editor-oferta');
    await expect(editor).toBeVisible();
    await page.waitForLoadState('networkidle');
    await editor.getByLabel('Descuento').fill('10');
    await expect(editor).toContainText('58.500');
    await editor.getByRole('button', { name: /Activar oferta|Actualizar/ }).click();
    await expect(editor.getByRole('status')).toContainText('Oferta guardada');
    await expect(editor.getByTestId('insignia-oferta')).toContainText('-10 %');
    await editor.getByRole('button', { name: 'Terminar oferta ahora' }).click();
    await expect(editor.getByRole('status')).toContainText('Oferta terminada');
    await expect(editor).toContainText('Sin oferta activa');
  });
});

test.describe('Planes, legal y páginas locales', () => {
  test('el plan Premium se destaca como exclusivo y hay garantías para todos los planes', async ({ page }) => {
    await page.goto('/para-negocios#planes');
    await expect(page.getByTestId('plan-premium')).toContainText('Todo incluido');
    await expect(page.getByTestId('plan-premium')).toContainText('«Premium»');
    await expect(page.getByTestId('plan-destacado')).toContainText('Recomendado');
    await expect(page.getByTestId('plan-premium')).not.toContainText('Recomendado');
    await expect(page.getByTestId('plan-gratis')).toContainText('Gratis');
    await expect(page.locator('[data-testid^="plan-"]').filter({ has: page.locator('h3') })).toHaveCount(3);
    await expect(page.getByRole('list', { name: 'Garantías en todos los planes' })).toContainText('Sin permanencia');
  });

  test('medios de pago y documentos legales citan la norma colombiana', async ({ page }) => {
    await page.goto('/legal/medios-de-pago');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Medios de pago');
    await expect(page.getByText('Ley 1480 de 2011, art. 51', { exact: false })).toBeVisible();
    await page.goto('/legal/terminos');
    await expect(page.getByText('Versión 0.2-borrador')).toBeVisible();
    await expect(page.getByRole('heading', { name: '9. Protección de niños, niñas y adolescentes' })).toBeVisible();
    await page.goto('/legal/cancelaciones');
    await expect(page.getByRole('table')).toContainText('Moderada');
  });

  test('páginas locales «categoría en municipio» y municipio en cada tarjeta del directorio', async ({ page }) => {
    await page.goto('/directorio/villeta/panaderias');
    await expect(page.getByRole('heading', { level: 1, name: 'Panaderías en Villeta' })).toBeVisible();
    await expect(page.getByTestId('municipio-negocio').first()).toContainText('Villeta');
    await page.goto('/negocios');
    const chips = page.getByTestId('municipio-negocio');
    await expect(chips.first()).toBeVisible();
    expect(await chips.count()).toBeGreaterThan(0);
    await page.goto('/destinos');
    // Orden pedido: Sasaima, Villeta y La Vega.
    await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: /^(Sasaima|Villeta|La Vega)$/ })).toHaveText(['Sasaima', 'Villeta', 'La Vega']);
    await expect(page.getByText('calle 80')).toHaveCount(0);
    await expect(page.getByText('a 1 h de Bogotá').first()).toBeVisible();
  });

  test('ingresar muestra cifras reales del catálogo', async ({ page }) => {
    await page.goto('/ingresar');
    await expect(page.getByRole('term').filter({ hasText: 'negocios locales' })).toBeVisible();
    await expect(page.getByRole('term').filter({ hasText: 'municipios' })).toBeVisible();
  });
});
