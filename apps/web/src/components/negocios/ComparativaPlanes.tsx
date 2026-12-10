import { Check, Minus } from 'lucide-react';
import { getTr } from '@/lib/i18n/server';
import { par, type Par } from '@/lib/i18n/idioma';

type Celda = Par | boolean;
interface Fila { que: Par; travelcol: Celda; otros: Celda }

/**
 * Comparación con un directorio típico de la región, sin nombrar a ninguna empresa. Los valores de
 * «otros» salen de tarifas públicas revisadas en diciembre de 2026; actualízalos si cambian.
 */
const FILAS: Fila[] = [
  { que: par('Plan gratis', 'Free plan'), travelcol: par('3 fotos, WhatsApp, llamada y mapa', '3 photos, WhatsApp, call and map'), otros: par('1 foto, sin WhatsApp', '1 photo, no WhatsApp') },
  { que: par('Plan intermedio', 'Middle plan'), travelcol: par('$29.900 al mes · 15 fotos', '$29,900 a month · 15 photos'), otros: par('$70.000 al mes · 8 fotos', '$70,000 a month · 8 photos') },
  { que: par('Plan más completo', 'Top plan'), travelcol: par('$79.900 al mes · 40 fotos', '$79,900 a month · 40 photos'), otros: par('$120.000 al mes · 15 fotos', '$120,000 a month · 15 photos') },
  { que: par('Estadísticas de visitas y clics', 'Visit and click stats'), travelcol: par('Desde el plan intermedio', 'From the middle plan'), otros: par('Solo en el plan más caro', 'Only on the top plan') },
  { que: par('Botón de WhatsApp', 'WhatsApp button'), travelcol: true, otros: par('Solo en planes pagos', 'Paid plans only') },
  { que: par('Reseñas, mensajes y sello Verificado', 'Reviews, messages and Verified badge'), travelcol: true, otros: false },
  { que: par('Reservas de hospedaje sin comisión', 'Lodging bookings with no commission'), travelcol: true, otros: false },
  { que: par('Al empezar', 'When you start'), travelcol: par('1 mes de regalo con el primer pago', '1 free month with the first payment'), otros: par('10 días de prueba', '10-day trial') },
];

export async function ComparativaPlanes() {
  const tr = await getTr();
  const celda = (v: Celda, destacar: boolean) =>
    v === true ? <Check className="mx-auto h-5 w-5 text-selva-600" aria-label={tr('Sí', 'Yes')} />
    : v === false ? <Minus className="mx-auto h-5 w-5 text-pizarra/60" aria-label={tr('No', 'No')} />
    : <span className={destacar ? 'font-semibold text-selva-900' : 'text-pizarra'}>{tr(v)}</span>;
  return (
    <section className="reveal mt-14" aria-labelledby="comparativa-titulo" data-testid="comparativa-planes">
      <h3 id="comparativa-titulo" className="text-center text-2xl font-bold text-selva-900">{tr('TravelCol frente a otros directorios', 'TravelCol compared with other directories')}</h3>
      <p className="mx-auto mt-1 max-w-xl text-center text-sm text-pizarra">{tr('Más fotos, mejores precios y más herramientas desde el plan gratis.', 'More photos, better prices and more tools from the free plan.')}</p>
      <div className="mt-6 overflow-x-auto rounded-xl2 bg-white shadow-tarjeta ring-1 ring-selva-900/5">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="text-[11px] tracking-wide uppercase">
              <th scope="col" className="px-5 py-3 font-semibold text-pizarra">{tr('Qué recibes', 'What you get')}</th>
              <th scope="col" className="bg-naranja-50 px-5 py-3 text-center font-semibold text-naranja-800">TravelCol</th>
              <th scope="col" className="px-5 py-3 text-center font-semibold text-pizarra">{tr('Directorio típico de la región', 'Typical regional directory')}</th>
            </tr>
          </thead>
          <tbody>
            {FILAS.map((f) => (
              <tr key={f.que[0]} className="border-t border-selva-900/5">
                <th scope="row" className="px-5 py-3 font-medium text-tinta">{tr(f.que)}</th>
                <td className="bg-naranja-50/60 px-5 py-3 text-center">{celda(f.travelcol, true)}</td>
                <td className="px-5 py-3 text-center">{celda(f.otros, false)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-center text-[11px] text-pizarra">{tr('Valores de referencia de tarifas públicas, diciembre de 2026. No incluyen IVA.', 'Reference values from public price lists, December 2026. VAT not included.')}</p>
    </section>
  );
}
