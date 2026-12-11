import type { Metadata } from 'next';
import { getTr } from '@/lib/i18n/server';
import { redirect } from 'next/navigation';
import { PanelShell, type PanelNavItem } from '@/components/panel/PanelShell';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Administración', robots: { index: false } };

// La API aplica la autorización real; aquí solo se ocultan secciones que SUPPORT no puede usar.

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const tr = await getTr();
  const G = {
    inicio: tr('Inicio', 'Home'), pagos: tr('Pagos', 'Payments'), ventas: tr('Reservas y eventos', 'Bookings and events'),
    directorio: tr('Directorio', 'Directory'), experiencias: tr('Experiencias', 'Experiences'), atencion: tr('Atención', 'Support'), sistema: tr('Sistema', 'System'),
  };
  // Módulos: cada grupo reúne lo que es del mismo tema (p. ej. todo lo de dinero queda en "Pagos").
  const NAV: Array<PanelNavItem & { adminOnly?: boolean }> = [
    { href: '/admin', label: tr("Resumen", "Overview"), icon: 'dashboard', exact: true, group: G.inicio },
    { href: '/admin/finanzas', label: tr("Todos los pagos", "All payments"), icon: 'money', group: G.pagos, adminOnly: true },
    { href: '/admin/pagos', label: tr("Pasarela y webhooks", "Gateway and webhooks"), icon: 'payments', group: G.pagos },
    { href: '/admin/reembolsos', label: tr("Reembolsos", "Refunds"), icon: 'refund', adminOnly: true, group: G.pagos },
    { href: '/admin/liquidaciones', label: tr("Liquidaciones", "Payouts"), icon: 'receipt', adminOnly: true, group: G.pagos },
    { href: '/admin/hospedaje', label: tr("Pagos a hoteles", "Hotel payouts"), icon: 'bed', group: G.pagos },
    { href: '/admin/pagos-a-terceros', label: tr("Pago a terceros", "Third-party payouts"), icon: 'payments', group: G.pagos },
    { href: '/admin/reservas', label: tr("Reservas", "Bookings"), icon: 'bookings', group: G.ventas },
    { href: '/admin/eventos', label: tr("Eventos", "Events"), icon: 'party', group: G.ventas },
    { href: '/admin/negocios', label: tr("Negocios", "Businesses"), icon: 'shop', exact: true, group: G.directorio },
    { href: '/admin/negocios/verificacion', label: tr("Verificación", "Verification"), icon: 'verified', group: G.directorio },
    { href: '/admin/negocios/reportes', label: tr("Reportes de negocios", "Business reports"), icon: 'flag', group: G.directorio },
    { href: '/admin/extras', label: tr("Extras y publicidad", "Extras and advertising"), icon: 'star', group: G.directorio },
    { href: '/admin/convenios', label: tr("Convenios con alcaldías", "Town hall agreements"), icon: 'shield', group: G.directorio, adminOnly: true },
    { href: '/admin/agencia', label: tr("Agencia digital", "Digital agency"), icon: 'megaphone', group: G.directorio },
    { href: '/admin/resenas', label: tr("Reseñas", "Reviews"), icon: 'star', group: G.directorio },
    { href: '/admin/solicitudes', label: tr("Solicitudes", "Applications"), icon: 'applications', group: G.experiencias },
    { href: '/admin/proveedores', label: tr("Proveedores", "Providers"), icon: 'verified', group: G.experiencias },
    { href: '/admin/servicios', label: tr("Experiencias", "Experiences"), icon: 'services', group: G.experiencias },
    { href: '/admin/pqr', label: 'PQR', icon: 'pqr', group: G.atencion },
    { href: '/admin/usuarios', label: tr("Usuarios", "Users"), icon: 'users', adminOnly: true, group: G.atencion },
    { href: '/admin/reportes', label: tr("Reportes", "Reports"), icon: 'chart', adminOnly: true, group: G.sistema },
    { href: '/admin/configuracion', label: tr("Configuración", "Settings"), icon: 'settings', adminOnly: true, group: G.sistema },
    { href: '/admin/auditoria', label: tr("Auditoría", "Audit log"), icon: 'audit', adminOnly: true, group: G.sistema },
    { href: '/cuenta/seguridad', label: tr("Seguridad", "Security"), icon: 'shield', group: G.sistema },
  ];
  const user = await requireSession('/admin', ['ADMIN', 'SUPPORT']);
  // La API rechaza el panel sin segundo factor; aquí se lleva directo a activarlo.
  if (user.mfaEnrollmentRequired) redirect('/cuenta/seguridad?requerido=1');
  const nav = NAV.filter((n) => !n.adminOnly || user.role === 'ADMIN').map((n) => ({ href: n.href, label: n.label, icon: n.icon, exact: n.exact, group: n.group }));
  return (
    <PanelShell avatarUrl={user.avatarUrl} title={user.fullName} subtitle={user.role === 'ADMIN' ? tr('Administración', 'Administration') : tr('Soporte', 'Support')} nav={nav}>
      {children}
    </PanelShell>
  );
}
