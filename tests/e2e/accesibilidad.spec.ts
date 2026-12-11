import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Accesibilidad automática (axe-core, reglas WCAG 2.1 A y AA). Falla ante violaciones "critical"
 * o "serious". Lo automático detecta cerca de un tercio de los problemas: no reemplaza la
 * revisión manual con lector de pantalla y teclado (ver docs/operacion/accesibilidad.md).
 */
const PAGINAS = ['/', '/destinos/villeta', '/negocios', '/ofertas', '/experiencias', '/ingresar', '/registro', '/contacto', '/legal', '/preguntas-frecuentes', '/eventos', '/eventos/demo-noche-de-velas-villeta', '/calendario-de-fiestas', '/destinos/villeta/historia', '/destinos/villeta/seguro'];

for (const ruta of PAGINAS) {
  test(`${ruta} sin problemas graves de accesibilidad`, async ({ page }) => {
    await page.goto(ruta);
    await page.waitForLoadState('networkidle');
    // Las animaciones de aparición dejan elementos en opacidad 0 hasta hacer scroll: se fuerzan visibles.
    await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important} .reveal{opacity:1!important;transform:none!important}' });
    const r = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('.leaflet-container')
      // Los logotipos están exentos del contraste mínimo (WCAG 1.4.3).
      .exclude('.logo-col')
      .analyze();
    const graves = r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    const resumen = graves.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 5).map((n) => n.target.join(' ')).join(' | ')}`);
    expect(resumen, resumen.join('\n')).toEqual([]);
  });
}
