import { Bird, Mountain, Trees, Utensils, Waves, Compass } from 'lucide-react';

const ICONS = { mountain: Mountain, waves: Waves, utensils: Utensils, trees: Trees, bird: Bird } as const;

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
