import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } };

export default async function CuentaLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession('/cuenta');
  const nav: PanelNavItem[] = [
    { href: '/cuenta', label: 'Resumen', icon: 'dashboard', exact: true, group: 'Inicio' },
    { href: '/cuenta/mensajes', label: 'Mensajes', icon: 'chat', badge: 'mensajes', group: 'Inicio' },
    { href: '/cuenta/notificaciones', label: 'Notificaciones', icon: 'bell', group: 'Inicio' },
    { href: '/cuenta/reservas', label: 'Mis reservas', icon: 'bookings', group: 'Viajes' },
    { href: '/cuenta/hospedajes', label: 'Mis hospedajes', icon: 'bed', group: 'Viajes' },
    { href: '/cuenta/favoritos', label: 'Favoritos', icon: 'heart', group: 'Viajes' },
    { href: '/cuenta/pagos', label: 'Pagos', icon: 'wallet', group: 'Pagos' },
    { href: '/cuenta/panel-negocios', label: 'Panel de negocios', icon: 'chart', group: 'Mis negocios' },
    { href: '/cuenta/negocios', label: 'Mis negocios', icon: 'shop', group: 'Mis negocios' },
    { href: '/cuenta/perfil', label: 'Perfil y datos', icon: 'user', group: 'Cuenta' },
    { href: '/cuenta/seguridad', label: 'Seguridad', icon: 'shield', group: 'Cuenta' },
  ];
  if (user.role === 'TOURIST') nav.push({ href: '/cuenta/ser-proveedor', label: 'Ser proveedor', icon: 'store', group: 'Cuenta' });
  return (
    <PanelShell title={user.fullName} avatarUrl={user.avatarUrl} subtitle="Mi cuenta" nav={nav}>
      {children}
    </PanelShell>
  );
}
