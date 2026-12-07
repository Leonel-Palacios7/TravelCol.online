import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

/** Ícono PNG (manifiesto, Google y logotipo en datos estructurados). */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f28c38', borderRadius: 112 }}>
        <svg width="380" height="380" viewBox="0 0 40 40">
          <circle cx="26" cy="13" r="6" fill="#fff6d6" />
          <path d="M4 30 L15 15 L21 23 L26 18 L36 30 Z" fill="#ffffff" />
          <path d="M5 34 C10 31.5 14 36 20 33.5 S30 31.5 35 34" fill="none" stroke="#17403c" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
