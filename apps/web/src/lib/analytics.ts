/**
 * Analítica opcional y respetuosa de la privacidad (sin cookies ni datos personales):
 * Plausible o Umami, propios o en la nube. Se activa solo con variables de entorno del servidor:
 *   ANALYTICS_PROVIDER = plausible | umami
 *   ANALYTICS_SCRIPT_URL = https://plausible.io/js/script.js  (o la URL de tu Umami)
 *   ANALYTICS_SITE_ID   = travelcol.online (Plausible: dominio) | <website-id> (Umami)
 * Sin estas variables no se carga nada.
 */
export interface AnalyticsConfig {
  provider: 'plausible' | 'umami';
  src: string;
  origin: string;
  attrs: Record<string, string>;
}

export function analyticsConfig(e: NodeJS.ProcessEnv = process.env): AnalyticsConfig | null {
  const provider = e.ANALYTICS_PROVIDER;
  const src = e.ANALYTICS_SCRIPT_URL;
  const site = e.ANALYTICS_SITE_ID;
  if ((provider !== 'plausible' && provider !== 'umami') || !src || !site) return null;
  let origin: string;
  try {
    const u = new URL(src);
    if (u.protocol !== 'https:' && u.hostname !== 'localhost') return null;
    origin = u.origin;
  } catch {
    return null;
  }
  return {
    provider,
    src,
    origin,
    attrs: provider === 'plausible' ? { 'data-domain': site } : { 'data-website-id': site },
  };
}
