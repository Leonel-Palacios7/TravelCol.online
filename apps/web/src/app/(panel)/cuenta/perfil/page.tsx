import { Download } from 'lucide-react';
import { requireSession } from '@/lib/session';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle, Section } from '@/components/panel/PanelShell';
import { ProfileForm } from '@/components/account/ProfileForm';
import { FotoPerfil } from '@/components/account/FotoPerfil';
import { ActionDialog } from '@/components/panel/ActionDialog';

export default async function PerfilPage() {
  const tr = await getTr();
  const user = await requireSession('/cuenta/perfil');
  return (
    <>
      <PanelTitle title={tr("Perfil y datos personales", "Profile and personal data")}>{tr("Actualiza tu información y ejerce tus derechos como titular de datos (Ley 1581 de 2012).", "Update your information and exercise your rights as a data subject (Colombian Law 1581 of 2012).")}</PanelTitle>
      <FotoPerfil nombre={user.fullName} url={user.avatarUrl ?? null} />
      <ProfileForm user={user} />
      <Section title={tr("Tus datos personales", "Your personal data")}>
        <div className="card space-y-4 p-6 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-lg text-pizarra"><strong className="text-tinta">{tr("Acceso:", "Access:")}</strong> {tr("descarga una copia de tus datos (perfil, consentimientos, reservas y reseñas) en formato JSON.", "download a copy of your data (profile, consents, bookings and reviews) in JSON format.")}</p>
            <a href="/api/v1/users/me/data-export" download="mis-datos-travelcol.json" className="btn-ghost"><Download className="h-4 w-4" aria-hidden />{tr("Descargar mis datos", "Download my data")}</a>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-selva-900/10 pt-4">
            <p className="max-w-lg text-pizarra"><strong className="text-tinta">{tr("Supresión:", "Deletion:")}</strong> {tr("solicita eliminar tus datos. Se radica una PQR y se conservan solo los registros contables que exige la ley.", "request deletion of your data. A request is filed and only the accounting records required by law are kept.")}</p>
            <ActionDialog
              label={tr("Solicitar supresión", "Request deletion")}
              variant="danger"
              small={false}
              title={tr("Solicitar supresión de datos", "Request data deletion")}
              description={tr("Crearemos un radicado y te responderemos por correo dentro de los plazos legales. Tus reservas activas pueden impedir la eliminación inmediata.", "We’ll open a request number and reply by email within the legal deadlines. Active bookings may prevent immediate deletion.")}
              endpoint="/users/me/deletion-request"
              submitLabel="Radicar solicitud"
            />
          </div>
        </div>
      </Section>
    </>
  );
}
