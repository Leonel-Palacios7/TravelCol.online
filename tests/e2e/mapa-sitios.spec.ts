import { expect, test } from '@playwright/test';

/**
 * GPS simulado: Chromium sin pantalla no avisa a watchPosition cuando cambia la ubicación emulada,
 * así que se reemplaza navigator.geolocation por uno que la prueba mueve con window.__moverGps().
 */
const gpsSimulado = () => {
  type Cb = (p: GeolocationPosition) => void;
  const vigilantes = new Map<number, Cb>();
  let actual = { latitude: 5.01129, longitude: -74.47018, accuracy: 25 };
  let id = 0;
  const posicion = () => ({ coords: { ...actual, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() }) as unknown as GeolocationPosition;
  const geo = {
    getCurrentPosition: (ok: Cb) => setTimeout(() => ok(posicion()), 10),
    watchPosition: (ok: Cb) => { id += 1; vigilantes.set(id, ok); setTimeout(() => ok(posicion()), 10); return id; },
    clearWatch: (n: number) => { vigilantes.delete(n); },
  };
  Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
  (window as unknown as { __moverGps: (lat: number, lng: number) => void }).__moverGps = (lat, lng) => {
    actual = { latitude: lat, longitude: lng, accuracy: 25 };
    for (const cb of vigilantes.values()) cb(posicion());
  };
};

test.describe('Mapa de sitios turísticos', () => {
  test('muestra los sitios con punto, lista los que faltan y sigue la ubicación del viajero', async ({ page }) => {
    await page.addInitScript(gpsSimulado);
    await page.goto('/destinos/villeta');
    const mapa = page.getByTestId('mapa-sitios');
    await mapa.scrollIntoViewIfNeeded();
    await expect(mapa.locator('.pin-sitio')).toHaveCount(4);
    await expect(mapa.getByTestId('sitios-sin-punto')).toContainText('Paseo Real');

    // Ventana del pin: nombre, cómo llegar (gratis, sin llave) y la fuente aproximada.
    const lista = mapa.getByTestId('lista-sitios-mapa');
    await lista.getByRole('button', { name: 'Salto de los Micos' }).click();
    const popup = mapa.locator('.leaflet-popup');
    await expect(popup).toContainText('Salto de los Micos');
    await expect(popup.getByRole('link', { name: /Cómo llegar/ })).toHaveAttribute('href', /google\.com\/maps\/dir\/\?api=1&destination=5\.01737,-74\.4801/);
    await expect(popup).toContainText('Zona aproximada · OpenStreetMap');

    // Ubicación en tiempo real: punto azul y distancias que se reordenan al moverse.
    await mapa.getByTestId('activar-ubicacion').click();
    await expect(mapa.getByTestId('estado-ubicacion')).toContainText('Siguiendo tu ubicación');
    await expect(mapa.locator('.pin-yo')).toHaveCount(1);
    await expect(lista.locator('li').first()).toContainText('Parque principal');
    await expect(lista.locator('li').first().getByTestId('distancia-sitio')).toContainText('a 0 m');

    await page.evaluate(() => (window as unknown as { __moverGps: (a: number, b: number) => void }).__moverGps(5.01737, -74.4801));
    await expect(lista.locator('li').first()).toContainText('Salto de los Micos');
    await expect(lista.locator('li').nth(1).getByTestId('distancia-sitio')).toContainText('km');

    await mapa.getByTestId('apagar-ubicacion').click();
    await expect(mapa.locator('.pin-yo')).toHaveCount(0);
    await expect(mapa.getByTestId('distancia-sitio')).toHaveCount(0);
  });

  test('los mapas del municipio muestran bancos, alcaldía, policía, salud y colegios, con filtros', async ({ page }) => {
    await page.goto('/destinos/villeta');
    const mapa = page.getByTestId('mapa-sitios');
    await mapa.scrollIntoViewIfNeeded();
    const capa = mapa.getByTestId('capa-lugares');
    await expect(capa).toContainText('Bancos y cajeros');
    await expect(capa).toContainText('Alcaldía');
    await expect(capa).toContainText('Policía');
    await expect(capa).toContainText('Plaza de mercado');
    await expect(capa).toContainText('Entidades públicas');
    // Colegios apagados al inicio para no llenar el mapa: 6 de 7 puntos visibles.
    await expect(mapa.locator('.pin-lugar')).toHaveCount(6);
    await capa.getByRole('button', { name: /Colegios/ }).click();
    await expect(mapa.locator('.pin-lugar')).toHaveCount(7);
    await capa.getByRole('button', { name: /Bancos y cajeros/ }).click();
    await expect(mapa.locator('.pin-lugar')).toHaveCount(6);
    // Solo en los mapas: la lista de sitios turísticos no los incluye.
    await expect(mapa.getByTestId('lista-sitios-mapa')).not.toContainText('Banco de prueba');
  });
});
