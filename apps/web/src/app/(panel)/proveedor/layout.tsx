import type { Metadata } from 'next';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { getTr } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Panel del proveedor', robots: { index: false } };


export default async function ProveedorLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const NAV: PanelNavItem[] = [
    { href: '/proveedor', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true },
    { href: '/proveedor/servicios', label: tr("Experiencias", "Experiences"), icon: 'services' },
    { href: '/proveedor/reservas', label: tr("Reservas", "Bookings"), icon: 'bookings' },
    { href: '/proveedor/finanzas', label: tr("Finanzas", "Finances"), icon: 'money' },
    { href: '/proveedor/documentos', label: tr("Documentos", "Documents"), icon: 'docs' },
    { href: '/proveedor/perfil', label: tr("Perfil público", "Public profile"), icon: 'store' },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield' },
  ];
  const user = await requireSession('/proveedor', ['PROVIDER']);
  return (
    <PanelShell title={user.fullName} subtitle={tr("Proveedor", "Provider")} nav={NAV}>
      {children}
    </PanelShell>
  );
}
