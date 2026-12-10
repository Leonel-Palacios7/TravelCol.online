/**
 * Decoración sobria para encabezados: curvas de nivel (como en un mapa topográfico) con una ruta
 * punteada y un punto de destino. Estática, en los tonos institucionales y de bajo contraste.
 */
export function DecorTopografico({ className }: { className?: string }) {
  const curvas = [
    'M40 210 C 110 150, 190 170, 250 120 S 380 60, 470 90',
    'M20 240 C 100 180, 200 205, 270 150 S 390 95, 500 120',
    'M60 270 C 140 220, 220 240, 300 185 S 410 135, 520 155',
    'M120 300 C 190 260, 260 275, 330 225 S 430 180, 540 195',
    'M210 70 C 250 40, 320 35, 360 60 S 420 120, 380 150 S 280 160, 250 130 S 180 100, 210 70 Z',
    'M240 80 C 270 62, 320 60, 345 78 S 385 118, 360 135 S 295 142, 272 122 S 222 98, 240 80 Z',
    'M275 92 C 292 82, 318 82, 330 95 S 345 118, 330 124 S 300 126, 290 115 S 262 100, 275 92 Z',
  ];
  return (
    <svg viewBox="0 0 560 320" fill="none" aria-hidden className={className}>
      <g stroke="#1f4a45" strokeOpacity="0.16" strokeWidth="1.2">
        {curvas.map((d) => <path key={d} d={d} />)}
      </g>
      <path d="M70 285 C 150 250, 190 215, 230 190 S 290 140, 305 108" stroke="#c4621f" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="70" cy="285" r="4" fill="#1f4a45" fillOpacity="0.35" />
      <circle cx="305" cy="108" r="11" fill="#f28c38" fillOpacity="0.18" />
      <circle cx="305" cy="108" r="5" fill="#c4621f" fillOpacity="0.8" />
    </svg>
  );
}
