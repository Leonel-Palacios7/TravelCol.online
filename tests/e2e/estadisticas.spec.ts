import { test, expect } from '@playwright/test';
import { DEMO, login } from './helpers';

/** Panel de estadísticas del negocio (planes Destacado y Premium): periodo, resultados y exportación. */
test('el dueño de un negocio Premium ve sus estadísticas, cambia el periodo y exporta CSV', async ({ page }) => {
  await login(page, 'negocios.demo@travelcol.local', DEMO.tourist.password);
  await page.goto('/cuenta/negocios');
  await page.getByRole('article').filter({ hasText: 'Hotel Mirador del Río' }).getByRole('link', { name: 'Editar' }).click();
  const panel = page.getByTestId('estadisticas-negocio');
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId('resultados-negocio')).toBeVisible();
  await expect(panel.getByText('Reservas confirmadas')).toBeVisible();

  await panel.getByRole('button', { name: '7 días' }).click();
  await expect(panel.getByRole('heading', { name: 'Estadísticas de los últimos 7 días' })).toBeVisible();
  await expect(panel.getByRole('button', { name: '7 días' })).toHaveAttribute('aria-pressed', 'true');

  const descarga = page.waitForEvent('download');
  await panel.getByTestId('exportar-estadisticas').click();
  expect((await descarga).suggestedFilename()).toBe('estadisticas-7-dias.csv');
});
