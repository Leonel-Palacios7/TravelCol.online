import { Bike, Bird, Camera, Coffee, Compass, Droplets, Footprints, Leaf, Mountain, Package, Palette, Tent, Trees, Users, Utensils, Waves, Wind } from 'lucide-react';

const ICONS = {
  mountain: Mountain, waves: Waves, utensils: Utensils, trees: Trees, bird: Bird,
  droplets: Droplets, coffee: Coffee, horse: Footprints, bike: Bike, tent: Tent,
  leaf: Leaf, wind: Wind, palette: Palette, users: Users, camera: Camera, package: Package,
} as const;

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
