import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Panel del proveedor', robots: { index: false } };


export default async function ProveedorLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const G = { inicio: tr('Inicio', 'Home'), exp: tr('Mis experiencias', 'My experiences'), pagos: tr('Pagos', 'Payments'), cuenta: tr('Mi cuenta', 'My account') };
  const NAV: PanelNavItem[] = [
    { href: '/proveedor', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true, group: G.inicio },
    { href: '/proveedor/servicios', label: tr("Experiencias", "Experiences"), icon: 'services', group: G.exp },
    { href: '/proveedor/reservas', label: tr("Reservas", "Bookings"), icon: 'bookings', group: G.exp },
    { href: '/proveedor/pagos', label: tr("Cobros", "Payments received"), icon: 'money', group: G.pagos },
    { href: '/proveedor/finanzas', label: tr("Liquidaciones", "Payouts"), icon: 'receipt', group: G.pagos },
    { href: '/proveedor/documentos', label: tr("Documentos", "Documents"), icon: 'docs', group: G.cuenta },
    { href: '/proveedor/perfil', label: tr("Perfil público", "Public profile"), icon: 'store', group: G.cuenta },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield', group: G.cuenta },
  ];
  const user = await requireSession('/proveedor', ['PROVIDER']);
  return (
    <PanelShell avatarUrl={user.avatarUrl} title={user.fullName} subtitle={tr("Proveedor", "Provider")} nav={NAV}>
      {children}
    </PanelShell>
  );
}
