import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="contenido" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
    </>
  );
}
