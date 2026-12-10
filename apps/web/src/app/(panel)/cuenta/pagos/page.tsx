import { PanelTitle } from '@/components/panel/PanelShell';
import { ModuloPagos } from '@/components/panel/ModuloPagos';
import { getTr } from '@/lib/i18n/server';

export const metadata = { title: 'Mis pagos' };

export default async function MisPagos({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const tr = await getTr();
  return (
    <>
      <PanelTitle title={tr('Mis pagos', 'My payments')}>
        {tr('Lo que has pagado en experiencias y hospedaje, con su estado.', 'What you have paid for experiences and lodging, with its status.')}
      </PanelTitle>
      <ModuloPagos vista="viajero" base="/cuenta/pagos" sp={await searchParams} tipos={['EXPERIENCIA', 'HOSPEDAJE']} />
    </>
  );
}
