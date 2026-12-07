'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Refresca la página unas cuantas veces mientras Wompi confirma el pago por webhook. */
export function AutoRefresh({ active, everyMs = 4000, max = 8 }: { active: boolean; everyMs?: number; max?: number }) {
  const router = useRouter();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active || n >= max) return;
    const t = setTimeout(() => {
      setN((x) => x + 1);
      router.refresh();
    }, everyMs);
    return () => clearTimeout(t);
  }, [active, n, max, everyMs, router]);
  return null;
}
