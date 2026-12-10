import { test } from '@playwright/test';

test('zz capturas del inicio', async ({ page }) => {
  test.skip(!process.env.CAPTURAS, 'solo bajo pedido');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: '/tmp/capturas-inicio/01-heroe.png' });
  const mun = page.locator('#destinos');
  await mun.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const tarjeta = page.locator('a[href="/destinos/villeta"]').nth(1);
  const box = await tarjeta.boundingBox();
  if (box) await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3);
  await page.waitForTimeout(800);
  await page.screenshot({ path: '/tmp/capturas-inicio/02-municipios-foco.png' });
  await page.locator('#comercio').scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '/tmp/capturas-inicio/03-comercio-cinta.png' });
  await page.goto('/para-negocios#planes');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: '/tmp/capturas-inicio/04-planes.png' });
});
