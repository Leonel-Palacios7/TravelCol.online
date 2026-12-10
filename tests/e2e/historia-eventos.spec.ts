import { expect, test, type Page } from '@playwright/test';
import { DEMO, login } from './helpers';

/** Fecha para un <input type="datetime-local"> dentro de N días, a las 19:00 (hora local del navegador). */
function enDias(n: number, hora = '19:00') {
  const d = new Date(Date.now() + n * 86_400_000);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${hora}`;
}

async function confirmar(page: Page, boton: string) {
  await page.getByRole('dialog').getByRole('button', { name: boton, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test.describe('Historia, calendario de fiestas y modo fiesta', () => {
  test('la historia de Villeta trae relato, línea del tiempo, datos curiosos y fuentes', async ({ page }) => {
    await page.goto('/destinos/villeta');
    await page.getByTestId('enlace-historia').click();
    await expect(page).toHaveURL(/\/destinos\/villeta\/historia$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Villeta');
    await expect(page.getByTestId('relato-historia')).toContainText('1551');
    const hitos = page.getByTestId('linea-tiempo').locator('li');
    expect(await hitos.count()).toBeGreaterThanOrEqual(6);
    expect(await page.getByTestId('datos-curiosos').locator('li').count()).toBeGreaterThanOrEqual(4);
    await expect(page.getByRole('link', { name: /Wikipedia/ }).first()).toHaveAttribute('href', /^https:\/\//);
  });

  test('Sasaima y La Vega tienen su propia historia', async ({ page }) => {
    await page.goto('/destinos/sasaima/historia');
    await expect(page.getByTestId('relato-historia')).toContainText('1605');
    await page.goto('/destinos/la-vega/historia');
    await expect(page.getByTestId('relato-historia')).toContainText('Chambata');
  });

  test('el calendario muestra fiestas por municipio y los festivos de Colombia', async ({ page }) => {
    await page.goto('/calendario-de-fiestas');
    await expect(page.getByTestId('proxima-fiesta')).toBeVisible();
    await expect(page.getByTestId('calendario-fiestas')).toContainText('Reinado Nacional de la Panela');
    expect(await page.getByTestId('festivos').locator('li').count()).toBeGreaterThanOrEqual(18);
    await page.goto('/calendario-de-fiestas?municipio=la-vega');
    await expect(page.getByTestId('calendario-fiestas')).toContainText('La Vega');
    await expect(page.getByTestId('calendario-fiestas')).not.toContainText('Reinado Nacional de la Panela');
  });

  test('en días de fiesta el inicio y el mapa se visten de fiesta (vista previa)', async ({ page }) => {
    await page.goto('/?fiesta=demo');
    await expect(page.getByTestId('aviso-fiesta')).toBeVisible();
    await expect(page.getByTestId('cielo-fiesta')).toBeAttached();
    await page.goto('/destinos/villeta?fiesta=demo');
    await expect(page.getByTestId('banderines-fiesta')).toBeVisible();
  });
});

test.describe('Eventos', () => {
  test('la página lista los próximos eventos y la ficha permite ver el lugar o escribir al organizador', async ({ page }) => {
    await page.goto('/eventos');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Próximos eventos');
    const tarjetas = page.getByTestId('tarjeta-evento');
    expect(await tarjetas.count()).toBeGreaterThanOrEqual(3);
    await page.goto('/eventos?municipio=la-vega');
    await expect(page.getByTestId('tarjeta-evento')).toHaveCount(1);
    await page.getByTestId('tarjeta-evento').first().click();
    await expect(page).toHaveURL(/\/eventos\/demo-concierto-tunas-la-vega$/);
    await expect(page.getByTestId('whatsapp-organizador')).toHaveAttribute('href', /^https:\/\/wa\.me\/57\d{10}/);
    await expect(page.getByTestId('ver-lugar')).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\//);
  });

  test.describe.serial('publicar un evento', () => {
    const titulo = `Feria de prueba E2E ${Date.now()}`;

    test('1. un usuario lo envía y queda en revisión', async ({ page }) => {
      await login(page, DEMO.tourist.email, DEMO.tourist.password);
      await page.goto('/eventos');
      await page.getByTestId('publicar-evento').click();
      await expect(page).toHaveURL(/\/cuenta\/eventos\/nuevo$/);
      const form = page.getByTestId('form-evento');
      await form.getByTestId('enviar-evento').click();
      await expect(form.getByRole('alert').filter({ hasText: 'Elige un municipio' })).toBeVisible();
      await form.getByLabel('Nombre del evento').fill(titulo);
      await form.getByLabel('Tipo').selectOption('FERIA');
      await form.getByLabel('Municipio').selectOption('sasaima');
      await form.getByLabel('Descripción').fill('Feria campesina con productos de la región, música y comida típica para toda la familia.');
      await form.getByLabel('Empieza').fill(enDias(20, '09:00'));
      await form.getByLabel('Termina (opcional)').fill(enDias(20, '17:00'));
      await form.getByLabel('Lugar').fill('Parque principal de Sasaima');
      await form.getByLabel('Precio (opcional)').fill('Entrada libre');
      await form.getByLabel('Nombre del organizador').fill('Junta de prueba');
      await form.getByLabel('WhatsApp').fill('3001234567');
      await form.getByTestId('enviar-evento').click();
      await expect(page.getByTestId('evento-enviado')).toContainText('en revisión');
      await page.goto('/cuenta/eventos');
      await expect(page.getByTestId('mis-eventos').locator('li', { hasText: titulo })).toContainText('En revisión');
    });

    test('2. la administración lo publica y aparece en Eventos', async ({ page }) => {
      await login(page, DEMO.admin.email, DEMO.admin.password);
      await page.goto('/admin/eventos?status=PENDING');
      const card = page.locator('article', { hasText: titulo });
      await card.getByRole('button', { name: 'Publicar' }).click();
      await confirmar(page, 'Publicar');
      await expect(page.locator('article', { hasText: titulo })).toHaveCount(0);
      // Consulta propia de esta prueba: la lista pública se guarda en caché 60 s por URL.
      await page.goto('/eventos?municipio=sasaima&categoria=FERIA');
      await expect(page.getByTestId('tarjeta-evento').filter({ hasText: titulo })).toBeVisible();
    });

    test('3. el autor lo puede cancelar y deja de mostrarse', async ({ page }) => {
      await login(page, DEMO.tourist.email, DEMO.tourist.password);
      await page.goto('/cuenta/eventos');
      const fila = page.getByTestId('mis-eventos').locator('li', { hasText: titulo });
      await expect(fila).toContainText('Publicado');
      await fila.getByRole('button', { name: 'Cancelar' }).click();
      await confirmar(page, 'Cancelar evento');
      await expect(page.getByTestId('mis-eventos').locator('li', { hasText: titulo })).toContainText('Cancelado');
      await page.goto('/eventos?categoria=FERIA');
      await expect(page.getByTestId('lista-eventos')).toBeVisible();
      await expect(page.getByText(titulo)).toHaveCount(0);
    });
  });
});
