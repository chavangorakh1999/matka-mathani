# 3D plan

How every generated model is used, scene by scene, with timing, loading and checks. Nothing here is built until the full set of models is in; then the work goes in the order at the end.

## Models

| File | Status | Real size used | Notes |
| --- | --- | --- | --- |
| `brass-bucket.glb` | in, used (chapter 3 pour) | 350 mm tall with the handle, rim 230 mm | |
| `clay-handi.glb` | in | 180 mm tall, 234 mm across | loading screen; dahi matka stand-in |
| `clay-handi-lid.glb` | in | 185 mm across | generated at 112 mm, scaled up |
| `brass-ladle.glb` | in | 380 mm long, bowl 85 mm | generated at 1 m |
| `ghee-pour-stream.glb` | in | 250 mm fall | generated 1 m tall, pale yellow and opaque: gets a translucent gold material in code |
| `milk-crown-splash.glb` | in | 120 mm across | generated 1 m; recoloured per liquid (milk white, ghee gold, chaas cream) |
| `wicker-basket.glb` | in | 280 mm across | 3 MB (dense weave); try a lower triangle count before use |
| `gauri.glb` | in | 1300 mm at the shoulder | one rigid mesh: turns and breathes, no walking |
| `milk-bottle.glb`, `chaas-bottle.glb`, `ghee-jar.glb`, `ghee-dolchi.glb`, `makkhan-dish.glb`, `paneer-board.glb` | waiting | see `docs/model-prompts.md` | shelf products; the ghee jar is also the end of the ghee pour |
| `dahi-matka.glb` | waiting (optional) | 120 mm tall | if it does not come, the clay handi plus a muslin cloth and string in code |
| `rack.glb`, `mathani.glb` | waiting (optional) | | without them the procedural rack stays and the mathani is skipped |

All models: optimised with `scripts/optimize-glb.sh` (about 1 MB each), loaded with the meshopt decoder through one manifest (`lib/models.ts`: url, real size, upright/forward fix, material overrides), and loaded only when their scene is near.

## Scenes

### 1. Loading screen: the handi fills (clay-handi, milk-crown-splash)

- A small 3D canvas in the preloader: the handi turning slowly, warm key light from the left.
- A thin milk stream falls into it from above; the milk surface inside rises with chapter 1's load progress (the pot's inside radius is measured from the mesh so the milk never pokes through the wall).
- At 100%: the stream stops, a small crown splash rises from the surface, and the clay lid drops on with a bounce; then the screen fades to chapter 1. (Built.)
- The flat SVG pot stays as the instant first paint and the fallback (no WebGL, reduced motion); the 3D pot replaces it once it has loaded.

### 2. Milking into the boil (brass-bucket, milk-crown-splash)

Built without the lid: a 3D lid on the painted boiling pot read badly over the video, so the lid moved to the loading screen. 3D assets play around the video, not on it.

Played over chapter 3's held first frame (its `intro`, about 2 viewport heights of scroll):

| Share of the intro | What happens |
| --- | --- |
| 0–15% | the bucket swings in from the top right |
| 12–25% | it tips |
| 22–60% | milk pours from inside the bucket over its lip into the handi; the crown splash pulses at the mouth with the drops and ripple |
| 60–70% | the stream thins and breaks off; the bucket tips back and leaves |
| 68–76% | the lid drops onto the handi with a small bounce |
| 76–90% | the lid rattles with the boil (three short lifts and tilts), steam puffs escape at the rim |
| 90–100% | the lid lifts off and away in a burst of steam as the boil video starts |

The lid's size and seat come from the same pot-mouth mapping as the pour, so it sits on the painted handi at any window size.

### 3. Ghee into the jar, and into the shop (brass-ladle, ghee-pour-stream, ghee-jar, milk-crown-splash in gold)

Played over chapter 6's held last frame (its `outro`), with the painted kadhai softening behind:

| Share of the outro | What happens |
| --- | --- |
| 0–15% | the glass jar rises into frame on the right; the kadhai blurs and dims |
| 10–25% | the ladle dips into the painted ghee and lifts out, dripping |
| 25–35% | it moves over the jar and tips |
| 30–70% | the ghee stream runs from the ladle lip into the jar (the stream model stretched to the gap, a flowing highlight scrolled along it); the ghee level rises inside the jar; a small gold splash at the surface |
| 70–80% | the stream thins and breaks; the ladle leaves |
| 80–92% | the green lid drops on and twists shut |
| 92–100% | the label turns to the front; the jar holds the centre as section 01 rises over the story |

The same jar then appears on the shelf when it drops into its slot, so the hand-off reads as one object.

### 4. The dairy shelf (product GLBs, milk-crown-splash, optional rack)

- Each procedural pack is replaced by its GLB at real relative size; printed labels stay as a separate band in code where a pack has a label.
- Landing splash: the crown splash GLB in the product's colour, scaled up and settling in about 0.4 s, with the existing droplets.
- Dahi: the dahi matka GLB, or the clay handi at matka size with a muslin cloth and string in code.
- If `rack.glb` arrives it replaces the procedural rack, with the shelf heights measured from it.

### 5. The basket (wicker-basket)

- A small 3D basket in the header button (its own tiny canvas, loaded after the first scroll).
- Add to basket: a mini copy of the product arcs from the card into the header basket, the basket dips and bounces, a small splash in the product's colour, the count ticks up.
- The drawer's empty state shows the basket turning slowly.

### 6. Gauri (gauri)

- The closing band: Gauri stands beside "Kal subah", turns her head and body a little towards the pointer, breathes (slow scale on the chest), the bell swings (the bell is part of the mesh, so the whole cow sways a touch instead).
- The 404 page and the empty basket can reuse her.

## Loading budget

| When | What loads |
| --- | --- |
| Preloader | clay-handi (1 MB) after chapter 1's first frames |
| After chapter 1 | bucket, lid, crown splash (3 MB) |
| Near chapter 5 | ladle, ghee stream, ghee jar (about 3 MB) |
| Shelf within one screen | the product GLBs (about 6 MB) |
| First scroll | wicker basket; Gauri near the closing band |

Phones get the same models with a lower pixel ratio. Reduced motion skips every animation and shows the still frames and the flat pot.

## Checks for each scene

- Stills at the key moments (entry, mid-pour, lid on, lift) at 1440×900 and 390×844.
- One recorded clip per scene.
- The model lands where it should at three window sizes (the pot-mouth mapping).
- No console errors; a model failing to load leaves the scene as it was, never a broken page.

## Order of work once the models are in

1. `lib/models.ts` manifest and loader (sizes, orientation, material overrides, lazy loading).
2. Scene 2: lid and crown splash added to the milk pour.
3. Scene 3: the ghee pour into the jar.
4. Scene 4: shelf products and the crown splash on landing.
5. Scene 1: the loading screen.
6. Scenes 5 and 6: the basket and Gauri.

## Where each model fits (3D around the video, not on it)

| Model | Built | Fits next |
| --- | --- | --- |
| brass-bucket | chapter 3 pour | Process card 01 ("milked at dawn") turning on hover |
| clay-handi | loading screen | the dahi matka on the shelf (with muslin and string); Process card for "set in clay" |
| clay-handi-lid | loading screen | — |
| milk-crown-splash | chapter 3 pour, loading screen | the peak of the milk seam (chapter 2 to 3), when the milk flood covers the screen; shelf landings for milk, chaas and dahi; the add-to-basket burst |
| crown splash in gold (same model) | — | the peak of the gold seam (chapter 5 to 6); the ghee landing on the shelf |
| brass-ladle + ghee-pour-stream | chapter 6 ghee pour | the ghee product card: picking ghee on the shelf ladles a little into the jar |
| wicker-basket | — | the header basket button; the target of the add-to-basket flight; the empty basket drawer |
| gauri | — | the closing band beside "Kal subah", following the pointer; the empty basket drawer; the 404 page |
| product packs (waiting) | — | the shelf; the product card; the lab report section (the tested batch's jar turning beside its results); basket drawer thumbnails |


## Built

- Gauri in the closing band: `components/three/GauriScene.tsx`, evening light (cool key, warm lantern), turns up to about 0.45 rad toward the pointer, breathes, contact shadow. Right of the band on desktop, above the card on phones.
- The basket: `BasketFlight.tsx` (full-screen pixel-space canvas only while the flight plays, 1.7 s; `window.__mmFlySpeed` slows it for screenshots) and `BasketSpin.tsx` in the empty drawer. The tiny canvas inside the header button was dropped: a live WebGL context for a 36 px icon costs more than it shows.
- The dahi matka on the shelf: the clay handi with a muslin cloth and string in code (`ClayMatka`), tinted `#a3948c` because the raw terracotta went bright red under the shelf's warm light.

## Removed

- `milk-crown-splash.glb`: taken out of the seam transitions, the chapter 3 pour and the loading screen at the owner's request (it looked inconsistent wherever it appeared). The plans above that mention it are void; the pours keep their drops and ripples.
- Product models in (milk bottle, chaas, ghee jar, makkhan dish, dolchi) and the rack; paneer still procedural. The ghee jar also replaced the coded jar in the chapter 6 pour. The rack is stretched 1.5x wider than tall to hold three products a shelf, so its end posts read chunky up close.
- Loading: models download after the loading screen, in page order (`lib/model-queue.ts`).
