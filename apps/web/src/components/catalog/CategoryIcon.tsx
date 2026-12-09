import { Bike, Bird, Coffee, Compass, Droplets, Landmark, Leaf, Moon, Mountain, Palette, Trees, Users, Utensils, Waves, Wind } from 'lucide-react';

const ICONS = {
  mountain: Mountain, waves: Waves, utensils: Utensils, trees: Trees, bird: Bird,
  coffee: Coffee, droplets: Droplets, wind: Wind, bike: Bike, landmark: Landmark,
  leaf: Leaf, palette: Palette, moon: Moon, users: Users,
} as const;

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
