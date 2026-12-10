import Link from 'next/link';
import type { ServiceCardDto } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { ServiceCard } from '@/components/catalog/ServiceCard';
import { FavoriteButton } from '@/components/booking/FavoriteButton';
import { BusinessCard } from '@/components/negocios/BusinessCard';
import type { BusinessPublic } from '@/lib/types';

import { getT } from '@/lib/i18n/server';
export default async function FavoritosPage() {
  const t = await getT();
  const [favs, negocios] = await Promise.all([
    apiGet<ServiceCardDto[]>('/users/me/favorites'),
    apiGet<BusinessPublic[]>('/me/business-favorites').catch(() => []),
  ]);
  return (
    <>
      <PanelTitle title={t('Favoritos')}>{t('Los comercios y experiencias que guardaste para tu viaje.')}</PanelTitle>
      <h2 className="mb-3 text-lg font-semibold text-selva-900">Comercios</h2>
      {negocios.length ? (
        <div className="mb-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="favoritos-negocios">
          {negocios.map((b) => <BusinessCard key={b.id} business={b} />)}
        </div>
      ) : (
        <div className="mb-10">
          <EmptyState title={t('Aún no guardas comercios')} action={<Link href="/negocios" className="btn-primary">{t('Ver comercios')}</Link>}>
            {t('Toca el corazón en una tienda, droguería u hospedaje para tenerlo a la mano.')}
          </EmptyState>
        </div>
      )}
      <h2 className="mb-3 text-lg font-semibold text-selva-900">Experiencias</h2>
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
        <EmptyState title={t('Aún no tienes favoritos')} action={<Link href="/experiencias" className="btn-miel">Explorar experiencias</Link>}>
          {t('Toca el corazón en una experiencia para guardarla aquí.')}
        </EmptyState>
      )}
    </>
  );
}
