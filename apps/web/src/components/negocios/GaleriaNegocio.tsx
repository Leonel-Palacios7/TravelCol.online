import { Images } from 'lucide-react';
import { Foto } from '@/components/ui/Foto';
import { galeriaNegocio } from '@/lib/fotos';
import { cn } from '@/lib/cn';

/**
 * Galería de lo que ofrece el negocio. Mientras el negocio no suba fotos propias se muestran
 * fotos de referencia de su categoría, y se dice así para no confundir al visitante.
 */
export function GaleriaNegocio({ categoria, slug, nombre, className }: { categoria: string; slug: string; nombre: string; className?: string }) {
  const fotos = galeriaNegocio(categoria, slug).slice(0, 5);
  if (fotos.length < 2) return null;
  return (
    <section aria-labelledby="galeria-titulo" className={className}>
      <h2 id="galeria-titulo" className="flex items-center gap-2 text-xl font-semibold text-selva-900">
        <Images className="h-5 w-5 text-naranja-600" aria-hidden />Fotos de {nombre}
      </h2>
      <ul className="mt-4 grid auto-rows-[9rem] grid-cols-2 gap-2 sm:auto-rows-[10rem] sm:grid-cols-4">
        {fotos.map((f, i) => (
          <li
            key={f.id}
            className={cn(
              'group relative overflow-hidden rounded-2xl bg-selva-50 ring-1 ring-selva-900/5',
              i === 0 && 'col-span-2 row-span-2',
            )}
          >
            <Foto foto={f} sizes={i === 0 ? '(min-width: 1024px) 400px, 100vw' : '(min-width: 1024px) 200px, 50vw'} className="transition duration-700 group-hover:scale-105" />
            <span className="sr-only">{f.alt}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-pizarra">Fotos de referencia de la categoría. Fotos: Unsplash (ver créditos).</p>
    </section>
  );
}
