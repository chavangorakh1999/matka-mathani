# Button

Pill-shaped buttons; one solid `khet` button per view carries the main action ("Add to basket", "Start subscription").

- **Classes:** `mm-btn` (khet primary); `mm-btn-lime` for actions over photos and illustrations ("Shop now" on the hero); `mm-btn-outline` for quiet actions on light surfaces; `mm-btn-round` for carousel arrows (one outline, one solid); `mm-btn-sm` for compact rows.
- **The consumer provides** a `<button>` (or `<a>` for navigation) with a short, verb-first, sentence-case label, and an `aria-label` on round arrow buttons.
- **States:** khet hover deepens to `khet-hover`; lime hover gains a 2px khet ring; focus shows the 2px `focus-ring`; `disabled` fades to 40% with the reason written next to it ("Sold out today").
- **Don't** put a lime button on a lime tile, use matka or ghee as button fills, or write labels in all caps.
