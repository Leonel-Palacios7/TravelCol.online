import type { Metadata } from 'next';
import { getTr } from '@/lib/i18n/server';
import { redirect } from 'next/navigation';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Administración', robots: { index: false } };

// La API aplica la autorización real; aquí solo se ocultan secciones que SUPPORT no puede usar.

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const NAV: Array<PanelNavItem & { adminOnly?: boolean }> = [
    { href: '/admin', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true },
    { href: '/admin/solicitudes', label: tr("Solicitudes", "Applications"), icon: 'applications' },
    { href: '/admin/proveedores', label: tr("Proveedores", "Providers"), icon: 'verified' },
    { href: '/admin/servicios', label: tr("Experiencias", "Experiences"), icon: 'services' },
    { href: '/admin/negocios', label: tr("Negocios", "Businesses"), icon: 'shop', exact: true },
    { href: '/admin/negocios/verificacion', label: tr("Verificación", "Verification"), icon: 'verified' },
    { href: '/admin/negocios/reportes', label: tr("Reportes de negocios", "Business reports"), icon: 'flag' },
    { href: '/admin/reservas', label: tr("Reservas", "Bookings"), icon: 'bookings' },
    { href: '/admin/pagos', label: tr("Pagos y webhooks", "Payments and webhooks"), icon: 'payments' },
    { href: '/admin/reembolsos', label: tr("Reembolsos", "Refunds"), icon: 'refund', adminOnly: true },
    { href: '/admin/liquidaciones', label: tr("Liquidaciones", "Payouts"), icon: 'receipt', adminOnly: true },
    { href: '/admin/hospedaje', label: tr("Pagos a hoteles", "Hotel payouts"), icon: 'bed' },
    { href: '/admin/pagos-a-terceros', label: tr("Pago a terceros", "Third-party payouts"), icon: 'payments' },
    { href: '/admin/resenas', label: tr("Reseñas", "Reviews"), icon: 'star' },
    { href: '/admin/eventos', label: tr("Eventos", "Events"), icon: 'party' },
    { href: '/admin/pqr', label: 'PQR', icon: 'pqr' },
    { href: '/admin/usuarios', label: tr("Usuarios", "Users"), icon: 'users', adminOnly: true },
    { href: '/admin/reportes', label: tr("Reportes", "Reports"), icon: 'chart', adminOnly: true },
    { href: '/admin/configuracion', label: tr("Configuración", "Settings"), icon: 'settings', adminOnly: true },
    { href: '/admin/auditoria', label: tr("Auditoría", "Audit log"), icon: 'audit', adminOnly: true },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield' },
  ];
  const user = await requireSession('/admin', ['ADMIN', 'SUPPORT']);
  // La API rechaza el panel sin segundo factor; aquí se lleva directo a activarlo.
  if (user.mfaEnrollmentRequired) redirect('/cuenta/seguridad?requerido=1');
  const nav = NAV.filter((n) => !n.adminOnly || user.role === 'ADMIN').map((n) => ({ href: n.href, label: n.label, icon: n.icon, exact: n.exact }));
  return (
    <PanelShell title={user.fullName} subtitle={user.role === 'ADMIN' ? 'Administración' : 'Soporte'} nav={nav}>
      {children}
    </PanelShell>
  );
}
