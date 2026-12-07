import { BedDouble, Coffee, Croissant, Pill, ShoppingBag, ShoppingCart, Store, Utensils, Wine, Wrench } from 'lucide-react';

const ICONS = {
  store: Store, pill: Pill, bed: BedDouble, wine: Wine, croissant: Croissant, cart: ShoppingCart,
  utensils: Utensils, coffee: Coffee, wrench: Wrench, shop: ShoppingBag,
} as const;

export function BusinessIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Store;
  return <Icon className={className} aria-hidden />;
}
