import { labelsFor, USER_ROLES } from '@travelcol/contracts';
import { apiGet } from '@/lib/api-server';
import { getTr, getIdioma } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { formatDate, formatDateTime } from '@/lib/format';
import { PanelTitle, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ActionDialog } from '@/components/panel/ActionDialog';

interface Row { id: string; email: string; fullName: string; role: string; status: string; emailVerifiedAt: string | null; lastLoginAt: string | null; createdAt: string }

export default async function UsuariosPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const tr = await getTr();
  const LBL = labelsFor(await getIdioma());
  const me = await requireSession('/admin/usuarios', ['ADMIN']);
  const sp = await searchParams;
  const q = new URLSearchParams({ page: sp.page ?? '1', ...(sp.q ? { q: sp.q } : {}) });
  const data = await apiGet<{ items: Row[]; total: number; page: number; pageSize: number }>(`/admin/users?${q}`);
  // PROVIDER solo se asigna aprobando una solicitud (con verificación); no se ofrece aquí.
  const roleOptions = USER_ROLES.filter((r) => r !== 'PROVIDER').map((r) => ({ value: r, label: LBL.role[r] }));
  return (
    <>
      <PanelTitle title={tr("Usuarios", "Users")}>{tr("Suspender revoca las sesiones activas de inmediato. Todos los cambios quedan en auditoría con su motivo.", "Suspending revokes active sessions immediately. Every change is recorded in the audit log with its reason.")}</PanelTitle>
      <form className="mb-4 flex gap-2" action="/admin/usuarios">
        <input name="q" defaultValue={sp.q} placeholder={tr("Buscar por nombre o correo", "Search by name or email")} className="input max-w-xs" aria-label={tr("Buscar usuario", "Search user")} />
        <button className="btn-ghost">{tr("Buscar", "Search")}</button>
      </form>
      <TableCard>
        <thead><tr><th>{tr("Usuario", "User")}</th><th>{tr("Rol", "Role")}</th><th>{tr("Estado", "Status")}</th><th>{tr("Último ingreso", "Last login")}</th><th className="text-right">{tr("Acciones", "Actions")}</th></tr></thead>
        <tbody>
          {data.items.map((u) => (
            <tr key={u.id}>
              <td><span className="font-medium">{u.fullName}</span><span className="block text-xs text-pizarra">{u.email} {tr("· desde", "· from")} {formatDate(u.createdAt, tr.idioma)}{!u.emailVerifiedAt && tr(' · sin verificar', ' · not verified')}</span></td>
              <td>{LBL.role[u.role as keyof typeof LBL.role] ?? u.role}</td>
              <td><StatusBadge status={u.status} /></td>
              <td className="whitespace-nowrap">{u.lastLoginAt ? formatDateTime(u.lastLoginAt, tr.idioma) : '—'}</td>
              <td className="text-right">
                {u.id !== me.id && (
                  <div className="flex justify-end gap-2">
                    {u.status === 'ACTIVE' ? (
                      <ActionDialog label={tr("Suspender", "Suspend")} variant="danger" title={`Suspender a ${u.fullName}`} endpoint={`/admin/users/${u.id}/status`} method="PATCH" fixed={{ status: 'SUSPENDED' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Suspender", "Suspend")} />
                    ) : (
                      <ActionDialog label={tr("Reactivar", "Reactivate")} variant="primary" title={`Reactivar a ${u.fullName}`} endpoint={`/admin/users/${u.id}/status`} method="PATCH" fixed={{ status: 'ACTIVE' }} fields={[{ name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Reactivar", "Reactivate")} />
                    )}
                    {u.role !== 'PROVIDER' && (
                      <ActionDialog label={tr("Cambiar rol", "Change role")} title={`Rol de ${u.fullName}`} endpoint={`/admin/users/${u.id}/role`} method="PATCH" fields={[{ name: 'role', label: tr("Nuevo rol", "New role"), type: 'select', options: roleOptions, defaultValue: u.role, required: true }, { name: 'reason', label: tr("Motivo", "Reason"), type: 'textarea', required: true }]} submitLabel={tr("Guardar", "Save")} />
                    )}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/usuarios" params={{ q: sp.q }} />
    </>
  );
}
