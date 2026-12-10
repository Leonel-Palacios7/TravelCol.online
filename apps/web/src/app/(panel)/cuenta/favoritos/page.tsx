import Link from 'next/link';
import type { ServiceCardDto } from '@travelcol/contracts';
import { getTr } from '@/lib/i18n/server';
import { apiGet } from '@/lib/api-server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { FavoriteButton } from '@/components/booking/FavoriteButton';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import type { BusinessPublic } from '@/lib/types';

export default async function FavoritosPage() {
  const tr = await getTr();
  const [favs, negocios] = await Promise.all([
    apiGet<ServiceCardDto[]>('/users/me/favorites'),
    apiGet<BusinessPublic[]>('/me/business-favorites').catch(() => []),
  ]);
  return (
    <>
      <PanelTitle title={tr("Favoritos", "Favorites")}>{tr("Los comercios y experiencias que guardaste para tu viaje.", "The businesses and experiences you saved for your trip.")}</PanelTitle>
      <h2 className="mb-3 text-lg font-semibold text-selva-900">{tr("Comercios", "Businesses")}</h2>
      {negocios.length ? (
        <div className="mb-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="favoritos-negocios">
          {negocios.map((b) => <BusinessCard key={b.id} business={b} />)}
        </div>
      ) : (
        <div className="mb-10">
          <EmptyState title={tr("Aún no guardas comercios", "You haven’t saved any businesses yet")} action={<Link href="/negocios" className="btn-primary">{tr("Ver comercios", "See businesses")}</Link>}>
            {tr("Toca el corazón en una tienda, droguería u hospedaje para tenerlo a la mano.", "Tap the heart on a shop, pharmacy or lodging to keep it handy.")}
          </EmptyState>
        </div>
      )}
      <h2 className="mb-3 text-lg font-semibold text-selva-900">{tr("Experiencias", "Experiences")}</h2>
      {favs.length ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {favs.map((s) => (
            <div key={s.id} className="relative">
              <ServiceCard service={s} />
              <div className="absolute top-3 right-3 z-10"><FavoriteButton serviceId={s.id} initial loggedIn /></div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={tr("Aún no tienes favoritos", "You don’t have favorites yet")} action={<Link href="/experiencias" className="btn-miel">{tr("Explorar experiencias", "Explore experiences")}</Link>}>
          {tr("Toca el corazón en una experiencia para guardarla aquí.", "Tap the heart on an experience to save it here.")}
        </EmptyState>
      )}
    </>
  );
}
