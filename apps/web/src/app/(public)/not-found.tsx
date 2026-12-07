import { NotFoundContent } from '@/components/ui/NotFoundContent';

/**
 * 404 dentro de la sección pública (p. ej. un negocio suspendido): el layout de (public) ya pinta
 * encabezado y pie, así que aquí solo va el contenido (antes salían duplicados).
 */
export default function PublicNotFound() {
  return <NotFoundContent />;
}
