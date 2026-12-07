import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { NoEncontrado } from '@/components/layout/NoEncontrado';

/** Rutas que no existen: el layout raíz no trae menú ni pie, así que se agregan aquí. */
export default function NotFound() {
  return (
    <>
      <Header />
      <NoEncontrado />
      <Footer />
    </>
  );
}
