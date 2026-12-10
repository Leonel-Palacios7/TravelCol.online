import { NoEncontrado } from '@/components/layout/NoEncontrado';

/** notFound() dentro de páginas públicas: su layout ya pone menú y pie, no se repiten. */
export default function NotFound() {
  return <NoEncontrado principal={false} />;
}
