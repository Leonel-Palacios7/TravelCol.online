/**
 * Pantalla de bienvenida animada (solo CSS, ver .splash en globals.css).
 * - Es decorativa (aria-hidden) y no retrasa el HTML: el contenido real ya está en la página.
 * - Se omite en las siguientes cargas de la misma sesión y con "reducir movimiento".
 */
export function Splash() {
  // Script mínimo y estático (sin datos del usuario): permitido por la CSP actual ('unsafe-inline').
  const skip = `try{if(sessionStorage.getItem('tc-splash')){document.documentElement.classList.add('splash-off')}else{sessionStorage.setItem('tc-splash','1')}}catch(e){}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: skip }} />
      <div className="splash" aria-hidden="true">
        <div className="flex flex-col items-center gap-5 text-ciruela-900">
          <svg viewBox="0 0 120 90" className="h-28 w-36">
            <circle className="splash-sol" cx="78" cy="30" r="17" fill="#f4803f" />
            <path className="splash-relleno" d="M6 78 L42 26 L62 52 L78 36 L114 78 Z" fill="#fbbd92" fillOpacity="0.55" />
            <path className="splash-montana" d="M6 78 L42 26 L62 52 L78 36 L114 78" fill="none" stroke="#3d2f48" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
            <path className="splash-montana" d="M6 86 C 24 78, 40 92, 60 85 S 96 78, 114 86" fill="none" stroke="#4cb592" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
          <p className="splash-texto text-2xl font-bold tracking-tight">
            Travel<span className="text-naranja-600">Col</span>
            <span className="text-base font-medium text-pizarra">.online</span>
          </p>
          <p className="splash-texto font-script text-2xl text-naranja-700" style={{ animationDelay: '0.7s' }}>
            Tu próximo viaje empieza aquí
          </p>
          <div className="mt-1 h-1 w-44 overflow-hidden rounded-full bg-ciruela-100">
            <div className="splash-barra franja-atardecer h-full w-full rounded-full" />
          </div>
        </div>
      </div>
    </>
  );
}
