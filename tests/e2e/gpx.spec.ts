import { test, expect } from '@playwright/test';

/** Rutas GPX: los sitios con punto del municipio se descargan como waypoints en un GPX válido. */
test('Villeta ofrece sus sitios turísticos en GPX', async ({ page, request }) => {
  await page.goto('/destinos/villeta');
  const enlace = page.getByTestId('descargar-gpx');
  await expect(enlace).toHaveAttribute('href', '/api/gpx/villeta');

  const r = await request.get('/api/gpx/villeta');
  expect(r.status()).toBe(200);
  expect(r.headers()['content-type']).toContain('application/gpx+xml');
  expect(r.headers()['content-disposition']).toBe('attachment; filename="sitios-villeta.gpx"');
  const xml = await r.text();
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  const valido = await page.evaluate((x) => {
    const doc = new DOMParser().parseFromString(x, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return null;
    return [...doc.getElementsByTagName('wpt')].map((w) => ({ lat: Number(w.getAttribute('lat')), lon: Number(w.getAttribute('lon')), name: w.getElementsByTagName('name')[0]?.textContent }));
  }, xml);
  expect(valido).not.toBeNull();
  expect(valido!.length).toBeGreaterThan(2);
  expect(valido!.map((w) => w.name)).toContain('Salto de los Micos');
  for (const w of valido!) {
    expect(w.lat).toBeGreaterThan(4);
    expect(w.lat).toBeLessThan(6);
    expect(w.lon).toBeGreaterThan(-75);
    expect(w.lon).toBeLessThan(-74);
  }

  expect((await request.get('/api/gpx/no-existe')).status()).toBe(404);
});
