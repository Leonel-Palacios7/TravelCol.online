import { cn } from '@/lib/cn';

/**
 * Logo propio del negocio (plan Premium). Fondo blanco y borde suave para logos con transparencia.
 * El nombre va al lado, por eso el logo es decorativo (alt vacío).
 */
export function LogoNegocio({ url, size = 64, className }: { url: string; nombre?: string; size?: number; className?: string }) {
  return (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={cn('shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-selva-900/10', className)}
      style={{ width: size, height: size }}
      data-testid="logo-negocio"
    />
  );
}
