import { PanelTitle } from '@/components/panel/PanelShell';
import { ModuloPagos } from '@/components/panel/ModuloPagos';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Pagos' };

export default async function AdminPagosModulo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession('/admin/finanzas', ['ADMIN']);
  const tr = await getTr();
  return (
    <>
      <PanelTitle title={tr('Todos los pagos', 'All payments')}>
        {tr('Experiencias, hospedaje y planes de negocios en un solo lugar. Filtra por municipio, tipo, estado y fechas.', 'Experiences, lodging and business plans in one place. Filter by town, type, status and dates.')}
      </PanelTitle>
      <ModuloPagos vista="admin" base="/admin/finanzas" sp={await searchParams} tipos={['EXPERIENCIA', 'HOSPEDAJE', 'CUOTA']} />
    </>
  );
}
