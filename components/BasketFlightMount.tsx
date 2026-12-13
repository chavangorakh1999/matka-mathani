'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const BasketFlight = dynamic(() => import('./three/BasketFlight'), { ssr: false });

/** Loads the add-to-basket flight (and the wicker basket model) once the shop comes near. */
export function BasketFlightMount() {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const shop = document.getElementById('shop');
    if (!shop) return setNear(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '1200px 0px' });
    io.observe(shop);
    return () => io.disconnect();
  }, []);
  return near ? <BasketFlight /> : null;
}
