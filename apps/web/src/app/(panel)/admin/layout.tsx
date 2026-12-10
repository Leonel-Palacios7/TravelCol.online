import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Administración', robots: { index: false } };

// La API aplica la autorización real; aquí solo se ocultan secciones que SUPPORT no puede usar.
const NAV: Array<PanelNavItem & { adminOnly?: boolean }> = [
  { href: '/admin', label: 'Resumen', icon: 'dashboard', exact: true, group: 'Inicio' },
  { href: '/admin/movimientos', label: 'Todos los pagos', icon: 'wallet', group: 'Pagos' },
  { href: '/admin/pagos', label: 'Pagos y webhooks', icon: 'payments', group: 'Pagos' },
  { href: '/admin/reembolsos', label: 'Reembolsos', icon: 'refund', adminOnly: true, group: 'Pagos' },
  { href: '/admin/liquidaciones', label: 'Liquidaciones', icon: 'receipt', adminOnly: true, group: 'Pagos' },
  { href: '/admin/pagos-proveedores', label: 'Pagos a proveedores', icon: 'money', adminOnly: true, group: 'Pagos' },
  { href: '/admin/hospedaje', label: 'Pagos a hoteles', icon: 'bed', group: 'Pagos' },
  { href: '/admin/solicitudes', label: 'Solicitudes', icon: 'applications', group: 'Catálogo' },
  { href: '/admin/proveedores', label: 'Proveedores', icon: 'verified', group: 'Catálogo' },
  { href: '/admin/servicios', label: 'Experiencias', icon: 'services', group: 'Catálogo' },
  { href: '/admin/negocios', label: 'Negocios', icon: 'shop', exact: true, group: 'Catálogo' },
  { href: '/admin/negocios/verificacion', label: 'Verificación', icon: 'verified', group: 'Catálogo' },
  { href: '/admin/eventos', label: 'Eventos', icon: 'calendar', group: 'Catálogo' },
  { href: '/admin/reservas', label: 'Reservas', icon: 'bookings', group: 'Operación' },
  { href: '/admin/pqr', label: 'PQR', icon: 'pqr', group: 'Operación' },
  { href: '/admin/resenas', label: 'Reseñas', icon: 'star', group: 'Operación' },
  { href: '/admin/negocios/reportes', label: 'Reportes de negocios', icon: 'flag', group: 'Operación' },
  { href: '/admin/usuarios', label: 'Usuarios', icon: 'users', adminOnly: true, group: 'Sistema' },
  { href: '/admin/reportes', label: 'Reportes', icon: 'chart', adminOnly: true, group: 'Sistema' },
  { href: '/admin/configuracion', label: 'Configuración', icon: 'settings', adminOnly: true, group: 'Sistema' },
  { href: '/admin/auditoria', label: 'Auditoría', icon: 'audit', adminOnly: true, group: 'Sistema' },
  { href: '/cuenta/seguridad', label: 'Seguridad', icon: 'shield', group: 'Sistema' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession('/admin', ['ADMIN', 'SUPPORT']);
  // La API rechaza el panel sin segundo factor; aquí se lleva directo a activarlo.
  if (user.mfaEnrollmentRequired) redirect('/cuenta/seguridad?requerido=1');
  const nav = NAV.filter((n) => !n.adminOnly || user.role === 'ADMIN').map((n) => ({ href: n.href, label: n.label, icon: n.icon, exact: n.exact, group: n.group }));
  return (
    <PanelShell title={user.fullName} avatarUrl={user.avatarUrl} subtitle={user.role === 'ADMIN' ? 'Administración' : 'Soporte'} nav={nav}>
      {children}
    </PanelShell>
  );
}
