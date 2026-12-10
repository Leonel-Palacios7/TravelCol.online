/** Esqueleto de carga de páginas públicas: imita la estructura de tarjetas con brillo. */
export default function Loading() {
  return (
    <div className="container-tc py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="esqueleto h-10 w-72 rounded-full" />
      <div className="esqueleto mt-3 h-4 w-96 max-w-full rounded-full" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="overflow-hidden rounded-xl2 bg-white shadow-tarjeta">
            <div className="esqueleto aspect-[4/3]" />
            <div className="space-y-2 p-5">
              <div className="esqueleto h-4 w-1/2 rounded-full" />
              <div className="esqueleto h-5 w-4/5 rounded-full" />
              <div className="esqueleto h-4 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
