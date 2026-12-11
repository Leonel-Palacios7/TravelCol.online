import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } };

export default async function CuentaLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const user = await requireSession('/cuenta');
  const G = { inicio: tr('Inicio', 'Home'), viajes: tr('Mis viajes', 'My trips'), pagos: tr('Pagos', 'Payments'), negocios: tr('Mis negocios', 'My businesses'), avisos: tr('Mensajes y avisos', 'Messages and alerts'), cuenta: tr('Mi cuenta', 'My account') };
  const nav: PanelNavItem[] = [
    { href: '/cuenta', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true, group: G.inicio },
    { href: '/cuenta/viajes', label: tr("Planificador de viaje", "Trip planner"), icon: 'route', group: G.viajes },
    { href: '/cuenta/reservas', label: tr("Mis reservas", "My bookings"), icon: 'bookings', group: G.viajes },
    { href: '/cuenta/hospedajes', label: tr("Mis hospedajes", "My stays"), icon: 'bed', group: G.viajes },
    { href: '/cuenta/favoritos', label: tr("Favoritos", "Favorites"), icon: 'heart', group: G.viajes },
    { href: '/cuenta/eventos', label: tr("Mis eventos", "My events"), icon: 'party', group: G.viajes },
    { href: '/cuenta/pagos', label: tr("Mis pagos", "My payments"), icon: 'money', group: G.pagos },
    { href: '/cuenta/negocios/cobros', label: tr("Cobros de mis negocios", "My businesses' income"), icon: 'payments', group: G.pagos },
    { href: '/cuenta/panel-negocios', label: tr("Panel de negocios", "Business dashboard"), icon: 'chart', group: G.negocios },
    { href: '/cuenta/negocios', label: tr("Mis negocios", "My businesses"), icon: 'shop', group: G.negocios },
    { href: '/cuenta/extras', label: tr("Extras y publicidad", "Extras and advertising"), icon: 'star', group: G.negocios },
    { href: '/cuenta/agencia', label: tr("Agencia digital", "Digital agency"), icon: 'megaphone', group: G.negocios },
    { href: '/cuenta/mensajes', label: tr("Mensajes", "Messages"), icon: 'chat', badge: 'mensajes', group: G.avisos },
    { href: '/cuenta/notificaciones', label: tr("Notificaciones", "Notifications"), icon: 'bell', group: G.avisos },
    { href: '/cuenta/perfil', label: tr("Perfil y datos", "Profile and data"), icon: 'user', group: G.cuenta },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield', group: G.cuenta },
  ];
  if (user.role === 'TOURIST') nav.push({ href: '/cuenta/ser-proveedor', label: tr("Ser proveedor", "Become a provider"), icon: 'store', group: G.cuenta });
  return (
    <PanelShell avatarUrl={user.avatarUrl} title={user.fullName} subtitle={tr("Mi cuenta", "My account")} nav={nav}>
      {children}
    </PanelShell>
  );
}
