'use client';

import { useState } from 'react';
import { Check, Copy, Gift, MessageCircle } from 'lucide-react';
import { useTr } from '@/lib/i18n/cliente';

/** Código y enlace para invitar a otros negocios: si pagan un plan, el que invitó gana meses de regalo. */
export function InvitarNegocios({ nombre, codigo, sitio, invitados, premiados, max, meses, creditoPendiente }: {
  nombre: string; codigo: string; sitio: string; invitados: number; premiados: number; max: number; meses: number; creditoPendiente: number;
}) {
  const tr = useTr();
  const [copiado, setCopiado] = useState(false);
  const enlace = `${sitio}/cuenta/negocios/nuevo?ref=${codigo}`;
  const texto = tr(
    `Te invito a publicar tu negocio en TravelCol, el directorio de Villeta, Sasaima y La Vega. Regístralo aquí y usa mi código ${codigo}: ${enlace}`,
    `I invite you to list your business on TravelCol, the directory of Villeta, Sasaima and La Vega. Register here and use my code ${codigo}: ${enlace}`,
  );
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      /* sin permiso del portapapeles: el enlace sigue visible para copiarlo a mano */
    }
  };
  const unidad = (n: number) => (n === 1 ? tr('mes', 'month') : tr('meses', 'months'));
  return (
    <section className="card p-6" aria-labelledby="invitar" data-testid="invitar-negocios">
      <h2 id="invitar" className="flex items-center gap-2 text-lg font-bold text-selva-900"><Gift className="h-5 w-5 text-naranja-600" aria-hidden />{tr('Invita a otro negocio y gana', 'Invite another business and earn')} {meses} {unidad(meses)}</h2>
      <p className="mt-1 text-sm text-pizarra">
        {tr(`Cuando un negocio que invitaste con tu código pague su plan, sumamos ${meses} ${unidad(meses)} a ${nombre}. Es una vez por negocio invitado y hasta ${max} premios por negocio.`, `When a business you invited with your code pays for a plan, we add ${meses} ${unidad(meses)} to ${nombre}. Once per invited business, up to ${max} rewards per business.`)}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <code className="rounded-xl bg-crema px-4 py-2 text-lg font-bold tracking-widest text-selva-900 ring-1 ring-selva-900/10" data-testid="codigo-referido">{codigo}</code>
        <button type="button" onClick={copiar} className="btn-ghost" data-testid="copiar-enlace-referido">
          {copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copiado ? tr('Enlace copiado', 'Link copied') : tr('Copiar enlace', 'Copy link')}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">
          <MessageCircle className="h-4 w-4" aria-hidden />{tr('Compartir por WhatsApp', 'Share on WhatsApp')}
        </a>
      </div>
      <p className="mt-3 text-sm text-selva-900" data-testid="resumen-referidos">
        {tr(`Invitaste ${invitados} ${invitados === 1 ? 'negocio' : 'negocios'}; ${premiados} ya pagó y te dio meses de regalo.`, `You invited ${invitados} ${invitados === 1 ? 'business' : 'businesses'}; ${premiados} already paid and earned you free months.`)}
        {creditoPendiente > 0 && ' ' + tr(`Tienes ${creditoPendiente} ${unidad(creditoPendiente)} guardado${creditoPendiente === 1 ? '' : 's'}: se aplica con tu próximo pago de un plan pago.`, `You have ${creditoPendiente} ${unidad(creditoPendiente)} saved: it is applied with your next paid-plan payment.`)}
      </p>
    </section>
  );
}
