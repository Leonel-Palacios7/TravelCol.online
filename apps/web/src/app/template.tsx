/**
 * Se vuelve a montar en cada navegación: aplica una transición suave de entrada a cada página
 * (respeta "reducir movimiento" desde globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="pagina-entrada">{children}</div>;
}
