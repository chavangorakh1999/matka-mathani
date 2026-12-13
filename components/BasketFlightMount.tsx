'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { afterLoadingScreen } from '@/lib/model-queue';

const BasketFlight = dynamic(() => import('./three/BasketFlight'), { ssr: false });

/** Loads the add-to-basket flight (and the wicker basket model) once the shop comes near. */
export function BasketFlightMount() {
  const [near, setNear] = useState(false);
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    afterLoadingScreen(() => {
      const shop = document.getElementById('shop');
      if (!shop) return setNear(true);
      io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '250% 0px' });
      io.observe(shop);
    });
    return () => io?.disconnect();
  }, []);
  return near ? <BasketFlight /> : null;
}
