import { SITE, SITE_NAME } from '@/lib/seo';
import { DESTINOS } from '@/lib/destinos';

/** Resumen del sitio para asistentes de IA y buscadores conversacionales (formato llms.txt). */
export const dynamic = 'force-static';

export function GET() {
  const destinos = Object.entries(DESTINOS)
    .map(([slug, d]) => `- [${slug === 'la-vega' ? 'La Vega' : slug[0]!.toUpperCase() + slug.slice(1)}](${SITE}/destinos/${slug}): clima ${d.clima.toLowerCase()}, ${d.desdeBogota}. Imperdibles: ${d.imperdibles.join(', ')}.`)
    .join('\n');
  const body = `# ${SITE_NAME}

> Directorio de negocios y experiencias turísticas de Villeta, Sasaima y La Vega (Cundinamarca, Colombia). Comercios locales con horario y WhatsApp, y experiencias con anfitriones verificados (RNT) que se reservan y pagan en línea con Wompi (PSE, Nequi, Daviplata y tarjetas).

## Municipios
${destinos}

## Páginas principales
- [Experiencias](${SITE}/experiencias): caminatas, aventura, parapente, café y panela, ríos y pozos, bienestar, historia, planes en familia y más.
- [Ofertas](${SITE}/ofertas): experiencias y hospedajes con descuento vigente; el descuento se aplica al pagar.
- [Comercios](${SITE}/negocios): droguerías, panaderías, hoteles, tiendas, supermercados y restaurantes.
- [Negocios en línea](${SITE}/negocios-en-linea): tiendas virtuales de la región con dominio propio verificado y envíos.
- [Próximos eventos](${SITE}/eventos): fiestas, conciertos, ferias y planes especiales por municipio, con contacto directo al organizador por WhatsApp.
- [Calendario de fiestas](${SITE}/calendario-de-fiestas): fiestas patronales y fechas especiales de cada municipio, más los festivos de Colombia.
- Historia de cada municipio: [Villeta](${SITE}/destinos/villeta/historia), [Sasaima](${SITE}/destinos/sasaima/historia), [La Vega](${SITE}/destinos/la-vega/historia), con línea del tiempo, datos curiosos y fuentes.
- [Publica tu negocio](${SITE}/para-negocios): planes mensuales sin permanencia ni comisión por venta.
- [Preguntas frecuentes](${SITE}/preguntas-frecuentes)
- [Centro legal](${SITE}/legal): términos, datos personales, cancelaciones, retracto, reversión y medios de pago según la ley colombiana.
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
