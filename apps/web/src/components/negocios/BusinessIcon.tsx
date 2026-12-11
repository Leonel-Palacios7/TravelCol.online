import {
  BedDouble, Beef, Bike, Beer, Car, Citrus, Coffee, Cog, Croissant, Fuel, Gift, IceCreamCone, PawPrint, Pencil, Pill,
  Scissors, Shirt, ShoppingBag, ShoppingCart, Store, Utensils, Wine, Wrench,
} from 'lucide-react';

const ICONS = {
  store: Store, pill: Pill, bed: BedDouble, wine: Wine, croissant: Croissant, cart: ShoppingCart,
  utensils: Utensils, coffee: Coffee, wrench: Wrench, shop: ShoppingBag,
  icecream: IceCreamCone, citrus: Citrus, beef: Beef, gift: Gift, beer: Beer, scissors: Scissors,
  paw: PawPrint, car: Car, bike: Bike, cog: Cog, fuel: Fuel, pencil: Pencil, shirt: Shirt,
} as const;

export function BusinessIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Store;
  return <Icon className={className} aria-hidden />;
}
