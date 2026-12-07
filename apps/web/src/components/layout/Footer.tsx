import Link from 'next/link';
import { Logo } from './Logo';
import { TornEdge } from '../ui/TornEdge';

export function Footer() {
  return (
    <footer className="relative mt-24 bg-selva-900 text-white/85">
      <TornEdge position="top" color="#17403c" />
      <div className="container-tc grid gap-10 pt-16 pb-10 md:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="text-sm leading-relaxed text-white/70">
            Conectamos viajeros con experiencias auténticas y a los anfitriones locales con nuevas oportunidades. Destinos: Villeta, Sasaima y La Vega, en Cundinamarca.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-naranja-300">Explora</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="transition-colors hover:text-naranja-200" href="/experiencias">Experiencias</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/destinos">Destinos</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/destinos/villeta">Villeta</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/destinos/sasaima">Sasaima</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/destinos/la-vega">La Vega</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/negocios">Comercio local</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/como-funciona">Cómo funciona</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/preguntas-frecuentes">Preguntas frecuentes</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-naranja-300">Empresa</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="transition-colors hover:text-naranja-200" href="/proveedores">Sé anfitrión</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/para-negocios">Publica tu negocio</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/contacto">Contacto y PQR</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/contacto?tipo=DATOS_PERSONALES">Tus datos personales</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-naranja-300">Legal</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="transition-colors hover:text-naranja-200" href="/legal/terminos">Términos y condiciones</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/legal/privacidad">Tratamiento de datos</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/legal/cancelaciones">Cancelaciones y reembolsos</Link></li>
            <li><Link className="transition-colors hover:text-naranja-200" href="/creditos">Créditos de fotografías</Link></li>
          </ul>
          <p className="mt-4 text-xs text-white/50">Pagos procesados por Wompi. TravelCol no almacena datos de tarjetas.</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-tc py-4 text-xs leading-relaxed text-white/60">
          TravelCol rechaza la explotación y el abuso sexual de niñas, niños y adolescentes en el turismo (Ley 679 de 2001 y Ley 1336 de 2009). Si conoces un caso, denúncialo en la Línea 141 del ICBF.
        </p>
      </div>
      <div className="border-t border-white/10">
        <div className="container-tc flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/55 sm:flex-row">
          <p>© {new Date().getFullYear()} TravelCol.online · Turismo local en Cundinamarca</p>
          <div className="franja-atardecer h-1.5 w-24 rounded-full" aria-hidden />
        </div>
      </div>
    </footer>
  );
}
