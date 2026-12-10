import { apiGet } from '@/lib/api-server';
import type { ProviderMe } from '@/lib/types';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle } from '@/components/panel/PanelShell';
import { ProviderProfileForm } from '@/components/provider/ProviderProfileForm';

export default async function PerfilProveedor() {
  const tr = await getTr();
  const me = await apiGet<ProviderMe>('/providers/me');
  return (
    <>
      <PanelTitle title={tr("Perfil público", "Public profile")}>
        {tr("Razón social:", "Legal name:")} {me.legalName} {tr("· NIT", "· Tax ID")} {me.taxId}{tr(". Para cambiar datos legales escríbenos desde Contacto.", ". To change legal details, write to us from Contact.")}
      </PanelTitle>
      <ProviderProfileForm initial={{ businessName: me.businessName, description: me.description, contactPhone: me.contactPhone, rntNumber: me.rntNumber }} />
    </>
  );
}
