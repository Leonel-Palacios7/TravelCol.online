import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Panel del proveedor', robots: { index: false } };

const NAV: PanelNavItem[] = [
  { href: '/proveedor', label: 'Resumen', icon: 'dashboard', exact: true, group: 'Inicio' },
  { href: '/proveedor/servicios', label: 'Experiencias', icon: 'services', group: 'Operación' },
  { href: '/proveedor/reservas', label: 'Reservas', icon: 'bookings', group: 'Operación' },
  { href: '/proveedor/pagos', label: 'Pagos', icon: 'wallet', group: 'Pagos' },
  { href: '/proveedor/finanzas', label: 'Finanzas', icon: 'money', group: 'Pagos' },
  { href: '/proveedor/cobros', label: 'Cobros', icon: 'payments', group: 'Pagos' },
  { href: '/proveedor/documentos', label: 'Documentos', icon: 'docs', group: 'Cuenta' },
  { href: '/proveedor/perfil', label: 'Perfil público', icon: 'store', group: 'Cuenta' },
  { href: '/cuenta/seguridad', label: 'Seguridad', icon: 'shield', group: 'Cuenta' },
];

export default async function ProveedorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession('/proveedor', ['PROVIDER']);
  return (
    <PanelShell title={user.fullName} avatarUrl={user.avatarUrl} subtitle="Proveedor" nav={NAV}>
      {children}
    </PanelShell>
  );
}
