/**
 * Analítica SIN cookies (opcional). Apagada si NEXT_PUBLIC_ANALYTICS_SRC está vacío.
 * - Plausible: NEXT_PUBLIC_ANALYTICS_PROVIDER=plausible, SRC=https://plausible.io/js/script.js, SITE_ID=travelcol.online
 * - Umami:     NEXT_PUBLIC_ANALYTICS_PROVIDER=umami,     SRC=https://<tu-umami>/script.js,   SITE_ID=<website-id>
 * Ninguna de las dos usa cookies ni guarda datos personales, por eso no requiere banner de cookies
 * (igual se menciona en la política de privacidad). La CSP permite su origen (src/proxy.ts).
 */
export function Analitica({ nonce }: { nonce?: string }) {
  const src = process.env.NEXT_PUBLIC_ANALYTICS_SRC;
  const site = process.env.NEXT_PUBLIC_ANALYTICS_SITE_ID;
  const provider = (process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER ?? 'plausible').toLowerCase();
  if (!src || !site || !/^https:\/\//.test(src)) return null;
  const attrs = provider === 'umami' ? { 'data-website-id': site } : { 'data-domain': site };
  return <script defer nonce={nonce} src={src} {...attrs} />;
}
