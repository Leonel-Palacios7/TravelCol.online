/**
 * Ilustración decorativa de turismo para los encabezados: globo aerostático, parapente,
 * palmeras, sol y aves (clima cálido de Villeta, Sasaima y La Vega). Sin montañas.
 */
export function EscenaTurismo({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 420 220" className={className} fill="none">
      {/* Sol */}
      <circle cx="300" cy="70" r="34" fill="#ffe7a3" opacity="0.8" />
      <circle cx="300" cy="70" r="48" stroke="#ffd3b0" strokeWidth="2" strokeDasharray="3 9" opacity="0.7" />
      {/* Aves */}
      <path d="M150 40 q7 -7 14 0 q7 -7 14 0" stroke="#c98a5e" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <path d="M186 26 q5 -5 10 0 q5 -5 10 0" stroke="#c98a5e" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
      {/* Globo aerostático */}
      <g className="animate-flotar" style={{ transformOrigin: '360px 90px' }}>
        <path d="M360 32c-21 0-36 16-36 36 0 20 18 36 28 48h16c10-12 28-28 28-48 0-20-15-36-36-36z" fill="#f9a05a" opacity="0.85" />
        <path d="M360 32c-8 0-14 16-14 36 0 20 6 36 6 48h16c0-12 6-28 6-48 0-20-6-36-14-36z" fill="#fff6d6" opacity="0.9" />
        <path d="M352 116l2 12M368 116l-2 12" stroke="#9a6b4b" strokeWidth="1.5" />
        <rect x="352" y="128" width="16" height="11" rx="2" fill="#b98352" />
      </g>
      {/* Parapente */}
      <g opacity="0.75">
        <path d="M60 70c18-14 52-14 70 0-8-4-62-4-70 0z" fill="#7fc8b4" />
        <path d="M62 71l30 38M95 66l0 43M128 71l-30 38" stroke="#6b8f86" strokeWidth="0.9" />
        <circle cx="95" cy="112" r="4" fill="#3f6f68" />
      </g>
      {/* Palmeras */}
      <g opacity="0.8">
        <path d="M232 220c4-40 10-70 24-98" stroke="#b98352" strokeWidth="6" strokeLinecap="round" />
        <path d="M256 122c-18-10-38-8-50 4 16-4 32-2 50-4zM256 122c-4-18-18-28-34-28 14 6 24 16 34 28zM256 122c10-16 28-22 44-16-16 2-30 8-44 16zM256 122c18-2 32 8 38 22-12-10-24-16-38-22zM256 122c-12 6-20 18-20 32 6-14 12-24 20-32z" fill="#5fae8f" />
        <path d="M398 220c-2-30-8-54-18-76" stroke="#b98352" strokeWidth="5" strokeLinecap="round" />
        <path d="M380 144c-14-8-30-6-40 3 13-3 26-1 40-3zM380 144c-2-14-13-22-26-22 11 5 19 13 26 22zM380 144c8-13 22-17 35-12-13 1-24 6-35 12zM380 144c14-1 25 7 30 18-9-8-19-13-30-18z" fill="#6cbc9b" />
      </g>
      {/* Agua (río o piscina) */}
      <path d="M150 206c20-8 40 8 60 0s40 8 60 0 40 8 60 0 40 8 60 0" stroke="#9fd4e6" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
