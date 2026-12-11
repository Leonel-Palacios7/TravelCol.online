import { Camera, Globe, MapPin, Megaphone, Palette, Sparkles } from 'lucide-react';

const ICONOS = { camera: Camera, megaphone: Megaphone, globe: Globe, 'map-pin': MapPin, palette: Palette } as const;

export function IconoAgencia({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONOS[icon as keyof typeof ICONOS] ?? Sparkles;
  return <Icon className={className} aria-hidden />;
}
