import { ImageResponse } from 'next/og';

export const alt = 'TravelCol.online: tours, planes y experiencias turísticas en Colombia';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Imagen para compartir en redes (Open Graph y X). Se genera sin recursos externos. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          color: '#17403c',
          background: 'linear-gradient(135deg, #fff6ee 0%, #ffe8d6 50%, #ffd3b0 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="88" height="88" viewBox="0 0 40 40">
            <circle cx="26" cy="13" r="7" fill="#f28c38" />
            <path d="M2 33 L14 16 L21 25 L26 19 L38 33 Z" fill="#17403c" />
            <path d="M3 36.5 C9 33.5 13 39 20 36 S31 33.5 37 36.5" fill="none" stroke="#8c86d9" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 700 }}>
            Travel<span style={{ color: '#e0762a' }}>Col</span>
            <span style={{ fontSize: 30, opacity: 0.7, alignSelf: 'flex-end', marginBottom: 8 }}>.online</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>Vive Colombia con anfitriones locales</div>
          <div style={{ fontSize: 32, opacity: 0.85 }}>Cascadas · Trapiches · Fincas · Aves · Aventura — Villeta · Sasaima · La Vega</div>
        </div>
        <div style={{ display: 'flex', height: 10, borderRadius: 999, background: 'linear-gradient(90deg, #d4eee3, #ffe29a 30%, #f9a05a 60%, #8c86d9)' }} />
      </div>
    ),
    size,
  );
}
