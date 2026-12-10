import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } };

export default async function CuentaLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const user = await requireSession('/cuenta');
  const nav: PanelNavItem[] = [
    { href: '/cuenta', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true },
    { href: '/cuenta/reservas', label: tr("Mis reservas", "My bookings"), icon: 'bookings' },
    { href: '/cuenta/mensajes', label: tr("Mensajes", "Messages"), icon: 'chat', badge: 'mensajes' },
    { href: '/cuenta/hospedajes', label: tr("Mis hospedajes", "My stays"), icon: 'bed' },
    { href: '/cuenta/favoritos', label: tr("Favoritos", "Favorites"), icon: 'heart' },
    { href: '/cuenta/eventos', label: tr("Mis eventos", "My events"), icon: 'party' },
    { href: '/cuenta/notificaciones', label: tr("Notificaciones", "Notifications"), icon: 'bell' },
    { href: '/cuenta/panel-negocios', label: tr("Panel de negocios", "Business dashboard"), icon: 'chart' },
    { href: '/cuenta/negocios', label: tr("Mis negocios", "My businesses"), icon: 'shop' },
    { href: '/cuenta/perfil', label: tr("Perfil y datos", "Profile and data"), icon: 'user' },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield' },
  ];
  if (user.role === 'TOURIST') nav.push({ href: '/cuenta/ser-proveedor', label: tr("Ser proveedor", "Become a provider"), icon: 'store' });
  return (
    <PanelShell title={user.fullName} subtitle={tr("Mi cuenta", "My account")} nav={nav}>
      {children}
    </PanelShell>
  );
}
