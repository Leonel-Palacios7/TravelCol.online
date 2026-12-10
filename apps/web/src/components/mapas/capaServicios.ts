'use client';
import { createElement } from 'react';
import { Banknote, Building2, Bus, CreditCard, GraduationCap, Hospital, Landmark, ShieldCheck, Store, type LucideIcon } from 'lucide-react';
import { SERVICIOS_MUNICIPIO, TIPOS_SERVICIO, type TipoServicio } from '@/lib/servicios-municipio';

const ICONO: Record<TipoServicio, LucideIcon> = {
  alcaldia: Landmark, policia: ShieldCheck, salud: Hospital, educacion: GraduationCap, banco: Banknote,
  cajero: CreditCard, gobierno: Building2, transporte: Bus, mercado: Store,
};

const comoLlegar = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/**
 * Agrega a un mapa de Leaflet la capa «Servicios del municipio» (alcaldía, policía, salud, colegios,
 * bancos…) de los municipios indicados, con un control para mostrarla u ocultarla y una leyenda.
 * Los textos de las ventanas se crean como nodos del DOM, nunca como HTML con datos.
 */
export async function agregarCapaServicios(
  L: typeof import('leaflet'),
  mapa: import('leaflet').Map,
  municipios: string[],
  t: (s: string, p?: Record<string, string | number>) => string,
  { leyenda: conLeyenda = true }: { leyenda?: boolean } = {},
) {
  const servicios = municipios.flatMap((m) => SERVICIOS_MUNICIPIO[m] ?? []);
  if (!servicios.length) return;
  const { renderToStaticMarkup } = await import('react-dom/server');
  const svg = (tipo: TipoServicio) => renderToStaticMarkup(createElement(ICONO[tipo], { size: 14, strokeWidth: 2.4, color: '#fff', 'aria-hidden': true }));
  const iconos = new Map<TipoServicio, import('leaflet').DivIcon>();
  const icono = (tipo: TipoServicio) => {
    if (!iconos.has(tipo)) {
      iconos.set(tipo, L.divIcon({
        className: 'pin-servicio',
        html: `<span style="--pin:${TIPOS_SERVICIO[tipo].color}">${svg(tipo)}</span>`,
        iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12],
      }));
    }
    return iconos.get(tipo)!;
  };

  const capa = L.layerGroup();
  for (const s of servicios) {
    const c = document.createElement('div');
    c.className = 'pin-popup';
    const cat = document.createElement('p'); cat.className = 'pin-popup-cat'; cat.textContent = t(TIPOS_SERVICIO[s.tipo].etiqueta);
    const n = document.createElement('strong'); n.textContent = t(s.nombre); n.style.display = 'block'; n.style.color = 'var(--color-selva-900)';
    c.append(cat, n);
    if (s.direccion) { const d = document.createElement('p'); d.textContent = s.direccion; c.append(d); }
    if (s.aprox) { const a = document.createElement('p'); a.textContent = t('Ubicación aproximada.'); a.style.fontStyle = 'italic'; c.append(a); }
    const ir = document.createElement('a'); ir.href = comoLlegar(s); ir.target = '_blank'; ir.rel = 'noopener'; ir.textContent = t('Cómo llegar →');
    c.append(ir);
    L.marker([s.lat, s.lng], { icon: icono(s.tipo), title: t(s.nombre), alt: t(s.nombre), keyboard: true, zIndexOffset: -200 }).bindPopup(c).addTo(capa);
  }
  capa.addTo(mapa);

  // Control: casilla para mostrar u ocultar la capa, con leyenda de los tipos presentes.
  const tipos = (Object.keys(TIPOS_SERVICIO) as TipoServicio[]).filter((k) => servicios.some((s) => s.tipo === k));
  const Control = L.Control.extend({
    onAdd() {
      const caja = L.DomUtil.create('div', 'capa-servicios');
      L.DomEvent.disableClickPropagation(caja);
      L.DomEvent.disableScrollPropagation(caja);
      const etiqueta = document.createElement('label');
      const casilla = document.createElement('input');
      casilla.type = 'checkbox'; casilla.checked = true;
      casilla.addEventListener('change', () => { if (casilla.checked) capa.addTo(mapa); else capa.remove(); detalles.hidden = !casilla.checked || !conLeyenda; });
      const txt = document.createElement('span'); txt.textContent = t('Servicios del municipio');
      etiqueta.append(casilla, txt);
      const detalles = document.createElement('details');
      const resumen = document.createElement('summary'); resumen.textContent = t('Ver leyenda');
      const leyenda = document.createElement('ul');
      for (const k of tipos) {
        const li = document.createElement('li');
        const punto = document.createElement('span'); punto.className = 'capa-servicios-punto'; punto.style.background = TIPOS_SERVICIO[k].color; punto.innerHTML = svg(k);
        const nombre = document.createElement('span'); nombre.textContent = t(TIPOS_SERVICIO[k].etiqueta);
        li.append(punto, nombre);
        leyenda.append(li);
      }
      detalles.append(resumen, leyenda);
      detalles.hidden = !conLeyenda;
      caja.append(etiqueta, detalles);
      return caja;
    },
  });
  new Control({ position: 'bottomleft' }).addTo(mapa);
  mapa.attributionControl?.addAttribution(t('Servicios: © colaboradores de OpenStreetMap (ODbL)'));
}
