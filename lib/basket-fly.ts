// Tiny event bus between the shop card and the add-to-basket flight (components/three/BasketFlight.tsx).
import type { ModelKind } from './catalog';

export type FlyDetail = { kind: ModelKind; liquid: string; x: number; y: number };

export const FLY = 'mm:basket-fly';
export const LANDED = 'mm:basket-landed';

export function flyToBasket(detail: FlyDetail) {
  window.dispatchEvent(new CustomEvent<FlyDetail>(FLY, { detail }));
}
