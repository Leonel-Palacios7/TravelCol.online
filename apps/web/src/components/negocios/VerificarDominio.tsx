'use client';

import { useEffect, useState } from 'react';
import { useTr } from '@/lib/i18n/cliente';
import { BadgeCheck, Copy, Globe, Loader2, RefreshCw } from 'lucide-react';
import { api, ClientApiError } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { FormAlert } from '@/components/forms/Field';

interface Estado { domain: string; verified: boolean; verifiedAt: string | null; txtHost: string; txtHostAlt: string; txtValue: string }

function Copiable({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const tr = useTr();
  const [ok, setOk] = useState(false);
  return (
    <div>
      <p className="text-xs font-semibold text-pizarra uppercase">{etiqueta}</p>
      <p className="mt-1 flex items-center gap-2 rounded-xl bg-white px-3 py-2 font-mono text-sm break-all ring-1 ring-selva-900/10">
        <span className="flex-1">{valor}</span>
        <button type="button" aria-label={tr(`Copiar ${etiqueta}`, `Copy ${etiqueta}`)} className="rounded-full p-1 text-pizarra hover:text-naranja-700"
          onClick={() => void navigator.clipboard?.writeText(valor).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); })}>
          <Copy className="h-4 w-4" aria-hidden />
        </button>
        {ok && <span className="text-xs text-selva-700" role="status">{tr("Copiado", "Copied")}</span>}
      </p>
    </div>
  );
}

/**
 * Negocio en línea: demuestra que el dominio es suyo publicando un registro TXT en su DNS
 * (igual que Google Search Console). Con el dominio verificado, la ficha muestra el sello.
 */
export function VerificarDominio({ businessId }: { businessId: string }) {
  const tr = useTr();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Estado>(`/me/businesses/${businessId}/domain`).then(setEstado).catch((e: unknown) => setError((e as Error).message));
  }, [businessId]);

  if (!estado) return error ? <FormAlert>{error}</FormAlert> : null;

  return (
    <section className="card space-y-4 p-6" aria-labelledby="dominio-titulo" data-testid="verificar-dominio">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="dominio-titulo" className="flex items-center gap-2 text-lg font-semibold text-selva-900">
          <Globe className="h-5 w-5 text-naranja-700" aria-hidden />{tr("Tu dominio:", "Your domain:")} {estado.domain}
        </h2>
        {estado.verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-selva-100 px-3 py-1 text-sm font-semibold text-selva-800" data-testid="dominio-verificado">
            <BadgeCheck className="h-4 w-4" aria-hidden />{tr("Verificado", "Verified")}{estado.verifiedAt ? ` el ${formatDate(estado.verifiedAt, tr.idioma)}` : ''}
          </span>
        ) : (
          <span className="rounded-full bg-miel-100 px-3 py-1 text-sm font-semibold text-tinta">{tr("Sin verificar", "Not verified")}</span>
        )}
      </div>
      {estado.verified ? (
        <p className="text-sm text-pizarra">{tr("Tu ficha muestra el sello «Dominio verificado». Deja el registro TXT publicado: lo revisamos cada día y, si desaparece, el sello se quita.", "Your listing shows the “Verified domain” badge. Keep the TXT record published: we check it every day and remove the badge if it disappears.")}</p>
      ) : (
        <>
          <p className="text-sm text-pizarra">
            {tr("Para mostrar el sello", "To show the badge")} <strong>{tr("Dominio verificado", "Verified domain")}</strong>{tr(", entra al panel donde compraste tu dominio (GoDaddy, Hostinger, Namecheap, Cloudflare, Wix…) y crea un registro", ", go to the panel where you bought your domain (GoDaddy, Hostinger, Namecheap, Cloudflare, Wix…) and create a record")} <strong>TXT</strong> {tr("con estos datos:", "with these details:")}
          </p>
          <div className="grid gap-3 rounded-2xl bg-arena p-4 sm:grid-cols-2">
            <Copiable etiqueta={tr("Tipo", "Type")} valor="TXT" />
            <Copiable etiqueta={tr("Nombre / host", "Name / host")} valor="_travelcol" />
            <div className="sm:col-span-2"><Copiable etiqueta={tr("Valor / contenido", "Value / content")} valor={estado.txtValue} /></div>
          </div>
          <p className="text-xs text-pizarra">{tr("Si tu proveedor pide el nombre completo, usa", "If your provider asks for the full name, use")} <code>{estado.txtHost}</code>{tr(". También sirve ponerlo en el dominio raíz (", ". Putting it on the root domain also works (")}<code>@</code>{tr("). Los cambios de DNS pueden tardar desde minutos hasta 24 horas.", "). DNS changes can take from minutes to 24 hours.")}</p>
          {error && <FormAlert>{error}</FormAlert>}
          <button
            type="button" className="btn-primary" disabled={cargando}
            onClick={async () => {
              setCargando(true);
              setError(null);
              try {
                setEstado(await api<Estado>(`/me/businesses/${businessId}/domain/verify`, { method: 'POST' }));
              } catch (e) {
                setError(e instanceof ClientApiError ? e.message : tr("No fue posible verificar ahora", "We couldn’t verify right now"));
              } finally {
                setCargando(false);
              }
            }}
          >
            {cargando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}{tr("Ya lo publiqué, verificar", "I published it, verify")}
          </button>
        </>
      )}
    </section>
  );
}
