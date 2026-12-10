import { test } from '@playwright/test';
import { DEMO, login, logout } from './helpers';

test('zz capturas de paneles', async ({ page }) => {
  test.skip(!process.env.CAPTURAS, 'solo bajo pedido');
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const fotos = async (rutas: [string, string][]) => {
    for (const [ruta, nombre] of rutas) {
      await page.goto(ruta);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `/tmp/capturas-paneles/${nombre}.png`, fullPage: true });
    }
  };
  await fotos([['/para-negocios#planes', '01-planes'], ['/destinos/villeta', '02-mapa-municipio']]);
  await login(page, DEMO.admin.email, DEMO.admin.password);
  await fotos([['/admin', '03-admin-inicio'], ['/admin/finanzas', '04-admin-pagos'], ['/admin/finanzas?municipio=villeta', '05-admin-pagos-villeta']]);
  await logout(page);
  await login(page, DEMO.provider.email, DEMO.provider.password);
  await fotos([['/proveedor', '06-proveedor-inicio'], ['/proveedor/pagos', '07-proveedor-pagos']]);
  await logout(page);
  await login(page, 'negocios.demo@travelcol.local', 'Demo-TravelCol-2026');
  await fotos([['/cuenta/panel-negocios', '08-negocio-inicio'], ['/cuenta/negocios/cobros', '09-negocio-cobros']]);
  await logout(page);
  await login(page, DEMO.tourist.email, DEMO.tourist.password);
  await fotos([['/cuenta', '10-viajero-inicio'], ['/cuenta/pagos', '11-viajero-pagos']]);
});

test('zz captura de la tabla comparativa', async ({ page }) => {
  test.skip(!process.env.CAPTURAS, 'solo bajo pedido');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/para-negocios');
  const tabla = page.getByTestId('comparativa-planes');
  await tabla.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await tabla.screenshot({ path: '/tmp/capturas-paneles/12-comparativa.png' });
});
