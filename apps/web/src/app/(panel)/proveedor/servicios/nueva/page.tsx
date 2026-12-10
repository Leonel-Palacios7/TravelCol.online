import Link from 'next/link';
import { apiGet } from '@/lib/api-server';
import { getTr } from '@/lib/i18n/server';
import type { CategoryRow, DestinationRow } from '@/lib/types';
import { PanelTitle } from '@/components/panel/PanelShell';
import { ServiceForm } from '@/components/provider/ServiceForm';

export default async function NuevaPage() {
  const tr = await getTr();
  const [categories, destinations] = await Promise.all([
    apiGet<CategoryRow[]>('/categories', { auth: false, revalidate: 300 }),
    apiGet<DestinationRow[]>('/destinations', { auth: false, revalidate: 300 }),
  ]);
  return (
    <>
      <Link href="/proveedor/servicios" className="text-sm text-tierra-600 hover:underline">{tr("← Experiencias", "← Experiences")}</Link>
      <PanelTitle title={tr("Nueva experiencia", "New experience")}>{tr("Se guarda como borrador. Luego podrás subir fotos, agregar fechas y enviarla a revisión.", "It is saved as a draft. Then you can upload photos, add dates and send it for review.")}</PanelTitle>
      <ServiceForm categories={categories} destinations={destinations} />
    </>
  );
}
