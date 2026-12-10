import { apiGet } from '@/lib/api-server';
import { formatDateTime } from '@/lib/format';
import { getTr } from '@/lib/i18n/server';
import { PanelTitle, TableCard } from '@/components/panel/PanelShell';
import { Pager } from '@/components/panel/Pager';

interface Row { id: string; action: string; entityType: string; entityId: string | null; metadata: unknown; requestId: string | null; createdAt: string; actor: { email: string } | null }

export default async function AuditoriaPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const tr = await getTr();
  const sp = await searchParams;
  const q = new URLSearchParams({ page: sp.page ?? '1', pageSize: '50', ...(sp.q ? { q: sp.q } : {}) });
  const data = await apiGet<{ items: Row[]; total: number; page: number; pageSize: number }>(`/admin/audit-logs?${q}`);
  return (
    <>
      <PanelTitle title={tr("Auditoría", "Audit log")}>{tr('Registro de acciones sensibles. Las IP se guardan como hash con sal; los secretos se omiten de los metadatos.', 'Log of sensitive actions. IPs are stored as salted hashes; secrets are left out of the metadata.')}</PanelTitle>
      <form className="mb-4 flex gap-2" action="/admin/auditoria">
        <input name="q" defaultValue={sp.q} placeholder={tr("Filtrar por acción (p. ej. LOGIN_FAILED)", "Filter by action (e.g. LOGIN_FAILED)")} className="input max-w-xs" aria-label={tr("Filtrar por acción", "Filter by action")} />
        <button className="btn-ghost">{tr("Filtrar", "Filter")}</button>
      </form>
      <TableCard>
        <thead><tr><th>{tr("Fecha", "Date")}</th><th>{tr("Acción", "Action")}</th><th>{tr("Actor", "Actor")}</th><th>{tr("Entidad", "Entity")}</th><th>{tr("Detalle", "Details")}</th></tr></thead>
        <tbody>
          {data.items.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">{formatDateTime(r.createdAt, tr.idioma)}</td>
              <td className="font-mono text-xs">{r.action}</td>
              <td className="text-xs">{r.actor?.email ?? 'sistema'}</td>
              <td className="text-xs">{r.entityType}<span className="block font-mono text-pizarra">{r.entityId?.slice(0, 8)}</span></td>
              <td className="max-w-72"><code className="block truncate text-xs text-pizarra" title={r.metadata ? JSON.stringify(r.metadata) : ''}>{r.metadata ? JSON.stringify(r.metadata) : '—'}</code></td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath="/admin/auditoria" params={{ q: sp.q }} />
    </>
  );
}
