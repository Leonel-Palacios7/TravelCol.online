'use client';

import { useTr } from '@/lib/i18n/cliente';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck, Banknote, BarChart3, Bell, BookOpen, CalendarCheck, ClipboardList, CreditCard, FileText, Heart,
  LayoutDashboard, MessageSquare, Receipt, RotateCcw, ScrollText, Settings, ShieldCheck, ShoppingBag, Star, Store, User, Users, Webhook, BedDouble, MessagesSquare, Flag, PartyPopper, Route, Megaphone } from 'lucide-react';
import { useMensajesNoLeidos } from '@/components/confianza/mensajesNoLeidos';
import { cn } from '@/lib/cn';

const ICONS = {
  dashboard: LayoutDashboard, bookings: CalendarCheck, heart: Heart, bell: Bell, user: User, store: Store,
  services: BookOpen, money: Banknote, docs: FileText, applications: ClipboardList, verified: BadgeCheck,
  payments: CreditCard, webhook: Webhook, refund: RotateCcw, receipt: Receipt, users: Users, settings: Settings,
  audit: ScrollText, star: Star, pqr: MessageSquare, chart: BarChart3, shield: ShieldCheck, shop: ShoppingBag, bed: BedDouble, chat: MessagesSquare, flag: Flag, party: PartyPopper, route: Route, megaphone: Megaphone,
} as const;
export type IconName = keyof typeof ICONS;

function ContadorMensajes() {
  const n = useMensajesNoLeidos();
  const tr = useTr();
  if (!n) return null;
  return <span className="ml-auto rounded-full bg-coral-600 px-1.5 text-[11px] leading-5 font-bold text-white" aria-label={tr(`${n} sin leer`, `${n} unread`)}>{n > 99 ? '99+' : n}</span>;
}

export function NavLink({ href, label, icon, exact, badge }: { href: string; label: string; icon: IconName; exact?: boolean; badge?: 'mensajes' }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  const Icon = ICONS[icon];
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors',
        active ? 'bg-naranja-500 text-tinta' : 'text-selva-900 hover:bg-selva-50',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
      {badge === 'mensajes' && <ContadorMensajes />}
    </Link>
  );
}
