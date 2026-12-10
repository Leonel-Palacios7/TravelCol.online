'use client';
import { useT } from '@/components/preferencias/Preferencias';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck, Banknote, BarChart3, Bell, BookOpen, CalendarCheck, CalendarDays, ClipboardList, CreditCard, FileText, Heart,
  LayoutDashboard, MessageSquare, Receipt, RotateCcw, ScrollText, Settings, ShieldCheck, ShoppingBag, Star, Store, User, Users, Webhook, BedDouble, MessagesSquare, Flag, Wallet } from 'lucide-react';
import { useMensajesNoLeidos } from '@/components/confianza/mensajesNoLeidos';
import { cn } from '@/lib/cn';

const ICONS = {
  dashboard: LayoutDashboard, bookings: CalendarCheck, heart: Heart, bell: Bell, user: User, store: Store,
  services: BookOpen, money: Banknote, docs: FileText, applications: ClipboardList, verified: BadgeCheck,
  payments: CreditCard, webhook: Webhook, refund: RotateCcw, receipt: Receipt, users: Users, settings: Settings,
  audit: ScrollText, calendar: CalendarDays, star: Star, pqr: MessageSquare, chart: BarChart3, shield: ShieldCheck, shop: ShoppingBag, bed: BedDouble, chat: MessagesSquare, flag: Flag, wallet: Wallet,
} as const;
export type IconName = keyof typeof ICONS;

function ContadorMensajes() {
  const t = useT();
  const n = useMensajesNoLeidos();
  if (!n) return null;
  return <span className="ml-auto rounded-full bg-coral-600 px-1.5 text-[11px] leading-5 font-bold text-white" aria-label={t('{p0} sin leer', { p0: n })}>{n > 99 ? '99+' : n}</span>;
}

export function NavLink({ href, label, icon, exact, badge }: { href: string; label: string; icon: IconName; exact?: boolean; badge?: 'mensajes' }) {
  const t = useT();
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  const Icon = ICONS[icon];
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
        active ? 'bg-naranja-500 font-semibold text-tinta shadow-sm' : 'text-selva-900 hover:bg-selva-50',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {t(label)}
      {badge === 'mensajes' && <ContadorMensajes />}
    </Link>
  );
}
