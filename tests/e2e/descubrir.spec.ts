import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import { API, registerAndVerify } from './helpers';

/**
 * "Descubrir y comparar" en el directorio: horario con "Abierto ahora", filtros, mapa (Leaflet +
 * OpenStreetMap), favoritos y reseñas con fotos.
 */
test.describe('Descubrir comercios', () => {
  test('la ficha muestra estado de horario, tabla semanal con "Hoy", mapa y reseñas con fotos', async ({ page }) => {
    await page.goto('/negocios/demo-panaderia-el-trigal');
    // El estado se calcula en el navegador: "Abierto · cierra…" o "Cerrado · abre…".
    await expect(page.getByTestId('estado-horario').first()).toHaveText(/^(Abierto|Cerrado)/);
    const tabla = page.getByRole('table');
    await expect(tabla.getByRole('row')).toHaveCount(7);
    await expect(tabla.getByText('Hoy')).toBeVisible();
    await expect(tabla.getByRole('row', { name: /Domingo/ })).toContainText('Cerrado');
    // El mapa se carga al acercarse a la pantalla.
    await page.getByTestId('mapa-negocios').scrollIntoViewIfNeeded();
    // Un pin del negocio; los demás son bancos, alcaldía, policía… de la capa del municipio.
    await expect(page.locator('.leaflet-marker-icon:not(.pin-lugar)')).toHaveCount(1);
    await expect(page.getByTestId('resena').first()).toBeVisible();
    await expect(page.getByRole('list', { name: 'Fotos de la reseña' }).first()).toBeVisible();
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join('\n');
    expect(ld).toContain('OpeningHoursSpecification');
    expect(ld).toContain('GeoCoordinates');
  });

  test('filtros: abierto ahora, WhatsApp y vista de mapa del directorio', async ({ page }) => {
    await page.goto('/negocios');
    await page.getByText('Más filtros').click();
    await page.getByLabel('Atiende por WhatsApp').check();
    await page.getByLabel('Ordenar por').selectOption({ label: 'Mejor calificados' });
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page).toHaveURL(/whatsapp=1/);
    await expect(page).toHaveURL(/orden=calificacion/);
    // La licorera demo no tiene WhatsApp (se verifica en la API: la página cachea el listado unos segundos).
    const api = await page.request.get(`${API}/businesses?whatsapp=1&pageSize=48`);
    expect((await api.json()).items.map((b: { name: string }) => b.name)).not.toContain('Licorera La Cosecha (DEMO)');
    // Mejor calificado primero: el mismo orden que devuelve la API (los datos demo cambian las calificaciones).
    const top = await page.request.get(`${API}/businesses?whatsapp=1&orden=calificacion&pageSize=48`);
    const items = (await top.json()).items as Array<{ name: string; rating: { avg: number } }>;
    expect(items[0]!.rating.avg).toBe(Math.max(...items.map((b) => b.rating.avg)));
    await expect(page.locator('article h3').first()).toContainText(items[0]!.name);

    // Los hoteles demo abren 24 horas: siempre aparecen con "abierto ahora".
    await page.goto('/negocios?abierto=1');
    await expect(page.getByText('Hotel Mirador del Río (DEMO)')).toBeVisible();
    await expect(page.getByText(/abiertos ahora/)).toBeVisible();

    await page.goto('/negocios?destination=villeta');
    await page.getByRole('link', { name: 'Mapa' }).click();
    await expect(page).toHaveURL(/vista=mapa/);
    await expect(page.getByTestId('mapa-negocios')).toBeVisible();
    await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
    expect(await page.locator('.leaflet-marker-icon').count()).toBeGreaterThan(3);
  });

  test('el municipio muestra el mapa de sus negocios', async ({ page }) => {
    await page.goto('/destinos/villeta');
    const mapa = page.getByRole('region', { name: 'Mapa de negocios en Villeta' });
    await mapa.scrollIntoViewIfNeeded();
    await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
  });
});

test.describe.serial('Favoritos y reseñas de un visitante', () => {
  const stamp = Date.now();
  const email = `visitante-${stamp}@prueba.test`;
  const password = `Clave-${randomUUID().slice(0, 8)}-Vis7`;

  test('sin sesión, el corazón lleva a iniciar sesión', async ({ page }) => {
    await page.goto('/negocios/demo-tienda-dona-rosa');
    await page.getByRole('button', { name: /Guardar Tienda Doña Rosa \(DEMO\) en favoritos/ }).click();
    await expect(page).toHaveURL(/\/ingresar\?next=%2Fnegocios%2Fdemo-tienda-dona-rosa/);
  });

  test('guarda un comercio en favoritos y lo ve en su cuenta', async ({ page }) => {
    await registerAndVerify(page, 'Visitante Favoritos', email, password);
    await page.goto('/negocios/demo-tienda-dona-rosa');
    const corazon = page.getByRole('button', { name: /Tienda Doña Rosa \(DEMO\).*favoritos/ });
    await expect(corazon).toBeEnabled();
    await corazon.click();
    await expect(corazon).toHaveAttribute('aria-pressed', 'true');
    // Al guardar se sugieren descuentos del mismo municipio en una ventana.
    const modal = page.getByTestId('modal-ofertas');
    await expect(modal.getByRole('heading', { name: /Descuentos en Villeta|Descuentos cerca de ti/ })).toBeVisible();
    await expect(modal.getByRole('link').filter({ hasText: /-\d+%/ }).first()).toBeVisible();
    await modal.getByRole('button', { name: 'Cerrar' }).click();
    await expect(modal).not.toBeVisible();
    await page.goto('/cuenta/favoritos');
    await expect(page.getByTestId('favoritos-negocios').getByText('Tienda Doña Rosa (DEMO)')).toBeVisible();
  });

  test('publica una reseña con estrellas y foto', async ({ page }) => {
    await registerAndVerify(page, 'Visitante Reseña', `resena-${stamp}@prueba.test`, password);
    await page.goto('/negocios/demo-tienda-dona-rosa#resenas');
    const form = page.getByRole('form', { name: /Reseña de Tienda Doña Rosa/ });
    await form.getByText('Publicar reseña').click();
    await expect(form.getByRole('alert')).toContainText('Elige de 1 a 5 estrellas');
    await form.locator('label', { hasText: '4 estrellas' }).click();
    await form.getByLabel('Tu experiencia').fill(`Nos atendieron muy bien y tenían todo para el asado del fin de semana (${stamp}).`);
    await form.locator('input[type="file"]').setInputFiles(path.join(__dirname, 'fixtures', 'foto-prueba.png'));
    await expect(form.getByRole('img', { name: 'Foto 1 seleccionada' })).toBeVisible();
    await form.getByRole('button', { name: 'Publicar reseña' }).click();
    await expect(page.getByRole('status')).toContainText('Tu reseña ya está publicada');
    await page.reload();
    await expect(page.getByTestId('resena').filter({ hasText: String(stamp) })).toBeVisible();
  });
  test('vistos recientemente, compartir y "no encontrado" con un solo menú', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/negocios/demo-panaderia-el-trigal');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { (navigator as { share?: unknown }).share = undefined; });
    await page.getByRole('button', { name: 'Compartir' }).click();
    await expect(page.getByText('Enlace copiado')).toBeVisible();
    await page.goto('/negocios');
    const vistos = page.getByRole('region', { name: 'Vistos recientemente' });
    await expect(vistos.getByRole('link', { name: /El Trigal/ })).toBeVisible();
    await vistos.getByRole('button', { name: 'Borrar historial' }).click();
    await expect(vistos).toHaveCount(0);

    await page.goto('/negocios/no-existe-este-negocio');
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
  });
});
