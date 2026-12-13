'use client';

import { ThreeGuard } from './three/ThreeGuard';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { mountEarly } from '@/lib/model-queue';

const BasketFlight = dynamic(() => import('./three/BasketFlight'), { ssr: false });

/** Loads the add-to-basket flight (and warms it up) early, in idle time after the models download. */
export function BasketFlightMount() {
  const [near, setNear] = useState(false);
  useEffect(() => mountEarly(document.getElementById('shop'), () => setNear(true)), []);
  return near ? (
    <ThreeGuard decorative>
      <BasketFlight />
    </ThreeGuard>
  ) : null;
}
