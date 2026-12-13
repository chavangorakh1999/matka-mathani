# Matka & Mathani: project brief for Claude Code

A concept dairy brand website: an immersive, scroll-driven story that follows milk from the cow, to curd set overnight in an earthen pot (matka), to hand-churning with a wooden churner (mathani, the bilona method), to butter, ghee, buttermilk and paneer, ending in a working shop. It is a portfolio piece showing full-stack and motion work.

Read these before building:

- `docs/story.md`: the concept, the 11 scroll chapters, products, shop interactions and backend scope.
- `design-system/README.md` and `design-system/tokens.json`: the visual rules and tokens. They override any colour, font or style mentioned in `docs/story.md`. Component patterns live in `design-system/components/` (`bundle.css` plus a `preview.html` and `README.md` per component).
- `docs/image-prompts.md`: how chapter images and videos are generated (Gemini / Veo), the shared style line, and words the image filters reject.
- `refs/inspiration/`: `kilnhouse-scroll-site.mp4` (the scroll-storytelling and desktop + mobile reference) and `milko-dairy-landing.webp` (the layout, palette and card style reference). Take inspiration only; do not copy them.

## Stack

- Next.js (App Router, TypeScript), Tailwind mapped to the design tokens (or CSS variables from `tokens.json`).
- GSAP + ScrollTrigger for scroll scenes, Lenis for smooth scroll.
- Chapter animation = WebP frame sequences, frame index driven by scroll progress, drawn by a Three.js / WebGL shader stage (`lib/story-gl.ts`); 2D canvases are the fallback without WebGL.
- Fonts are self-hosted from `@fontsource` files in `app/fonts/` via `next/font/local` (no Google Fonts request).
- Backend later: NestJS or Express + PostgreSQL, Razorpay, for catalogue, basket discount, subscriptions, QR batch pages, orders.

## Assets that exist now

| Path | What |
| --- | --- |
| `assets/video/ch1-desktop.mp4` | Chapter 1, 1280x720, 10 s, 24 fps. Gauri wakes at sunrise, lifts her head, ends looking at the camera. |
| `assets/video/ch1-mobile.mp4` | Chapter 1, 720x1280 vertical, same scene. |
| `public/frames/ch1-desktop/frame_001..120.webp` | Desktop scroll frames, 12 fps extraction. |
| `public/frames/ch1-mobile/frame_001..120.webp` | Mobile scroll frames. |
| `assets/video/ch2-desktop.mp4` | Chapter 2, 1280x720, 10 s. Inside the shed at sunrise: a woman milks the cow into a brass bucket while the calf stands beside her. |
| `assets/video/ch2-calf-desktop.mp4` | 4 s (Gemini): outside the shed at sunrise, the calf drinks from Gauri first. |
| `assets/video/ch2-combined-desktop.mp4` | The calf clip then the milking video, joined with a 0.6 s crossfade (13.4 s). Chapter 2's frames come from this. |
| `public/frames/ch2-desktop/frame_001..161.webp` | Chapter 2 desktop frames (calf first, then the bucket). No vertical video yet: phones crop at `mobileFocusX: 0.72`. |
| `public/frames/ch2..6-mobile/` | Phone sets for chapters 2 to 6: 406x720 crops of the desktop frames at each chapter's `mobileFocusX` (what a 9:16 screen shows), WebP q70, about a third of the bytes. Remake them whenever a desktop set changes. |
| `assets/video/ch3-desktop.mp4` | Chapter 3, 1280x720, 10 s (Gemini). Milk in a clay handi on a wood-fired chulha, steam rising; a woman enters from the right and stirs. Carries the Gemini sparkle mark bottom right. |
| `public/frames/ch3-desktop/frame_001..120.webp` | Chapter 3 desktop frames; phones crop at `mobileFocusX: 0.52` (the pot). |
| `assets/video/ch4-desktop.mp4` | Chapter 4, 1280x720, 10 s (Gemini). The matka under muslin by a diya at night; the window turns from moonlight to dawn. No people. |
| `public/frames/ch4-desktop/frame_001..120.webp` | Chapter 4 desktop frames; phones crop at `mobileFocusX: 0.62` (matka and diya). |
| `assets/video/ch5-desktop.mp4` | Chapter 5, 1280x720, 10 s (Gemini). Hands with bangles pull the rope; the mathani spins in the matka and makkhan gathers. Hands only. |
| `public/frames/ch5-desktop/frame_001..120.webp` | Chapter 5 desktop frames; phones crop at `mobileFocusX: 0.55`. |
| `assets/video/ch6-desktop.mp4` | Chapter 6, 1280x720, 10 s (Gemini). Makkhan melting into golden ghee in an iron kadhai on the chulha; the camera pushes in from the glass jar and dolchi to the kadhai. No people. |
| `public/frames/ch6-desktop/frame_001..120.webp` | Chapter 6 desktop frames; phones crop at `mobileFocusX: 0.6`. |
| `public/models/brass-bucket.glb` | Brass bucket, generated with Tripo (147 MB, 4.9 M triangles) and optimised with `scripts/optimize-glb.sh` to 1.1 MB (meshopt, 1024 px WebP textures). Real size, metres, 350 mm tall. |
| `public/models/clay-handi.glb` | Terracotta handi, Tripo (146 MB) optimised to 0.96 MB. Real size, 180 mm tall, 234 mm across. Used on the loading screen (`ClayPot.tsx`) and as the dahi matka on the shelf (`ClayMatka` in `DairyModels.tsx`: tinted down, set curd inside, a muslin cloth that follows the pot's measured outline with folds below the string; the procedural pot shows while it loads). |
| `public/models/clay-handi-lid.glb` | Optimised; drops onto the pot on the loading screen. The milk crown splash model was removed everywhere (seams, chapter 3 pour, loading screen): it looked out of place. Don't bring it back. |
| `public/models/brass-ladle.glb` | Optimised; used in the chapter 6 ghee pour. |
| `public/models/ghee-pour-stream.glb` | Optimised; not used (stretching it looked cut, the stream is drawn as a tube instead). |
| `public/models/gauri.glb` | Optimised; stands in the closing band (`components/three/GauriScene.tsx`), turning toward the pointer and breathing, loaded when the section comes near; skipped with reduced motion. |
| `public/models/milk-bottle.glb`, `chaas-bottle.glb`, `ghee-jar.glb`, `makkhan-dish.glb`, `ghee-dolchi.glb` | Product models (Tripo, about 1 MB each), one mesh each with a blank cream label band. On the shelf via `GlbProduct` in `DairyModels.tsx` (the `GLB` table: size in shelf units, label band centre and height measured from the texture); the site prints its label over the band, twice around and squeezed to the band's proportions so it reads whole. Procedural packs show while they load. Paneer is still procedural (no model yet). |
| `public/models/rack.glb` | The shelf's wooden rack: middle and bottom shelves matched to `SHELF_Y`, stretched to 10.3 wide; the floor moved up to its feet (`FLOOR_Y`). Shelves in code show while it loads. |
| `public/models/mathani.glb` | The wooden churner; optimised, not used yet (planned as the Process scroll indicator). |
| `public/models/wicker-basket.glb` | Optimised harder (ratio 0.008, 512 px textures, 0.88 MB). Add to basket (`components/three/BasketFlight.tsx`, loaded when the shop is near): the basket drops out of the header button, the pack arcs from the card into it, it dips, throws drops in the product's colour and rises back; the header count ticks up on landing (`lib/basket-fly.ts` events). It also turns in the empty drawer (`BasketSpin.tsx`). Generated at normalised sizes; real sizes and the use of each are in `docs/3d-plan.md`. |

3D models: prompts and real sizes are in `docs/model-prompts.md`; how each is used, scene by scene, is in `docs/3d-plan.md` (built once the full set is in). Run every generated GLB through `scripts/optimize-glb.sh` and compare it with the original before using it; never commit the raw file.

Load `ch1-desktop` frames at 768px and wider, `ch1-mobile` below. Preload chapter 1 during the preloader: the loading screen waits only for its coarse first pass (21 frames, about 1.5 MB), the rest fills in behind; later chapters queue after it. Desktop frames are WebP q68 (re-encoded from the first extraction, about 40% smaller). Show a still frame (the last frame) when `prefers-reduced-motion` is set.

## Chapter layout

The picture is drawn on the GPU (`lib/story-gl.ts`): one full-screen Three.js shader draws the chapter frame (blending the next frame by the fractional index), its feathered box and the blurred ambient glow, a pointer-follow depth drift, a warm light leak, vignette and grain. Chapter seams are shader transitions set per chapter with `transition`: `fade`, `milk` (milk floods down from the top and drains into the next chapter), `smoke`, `swirl` (the churn), `gold` (ghee). 3D props are drawn into the same canvas over the frames: `lib/pour3d.ts` plays chapter 3's `intro` as a real pour (the brass bucket from `public/models/brass-bucket.glb`, scaled from real sizes, swings in, tips and pours a tapered milk stream with splash drops and a ripple into the handi of the held first frame at the surface, then swings away). Both pours fall like liquid: the stream's front and, when the pour stops, its tail move as t squared, and its ends are rounded (a drop at the front, a thinning thread at the tail). 3D props cannot be hidden behind the painted frame, so they are kept above or inside the painted shapes; and they should play around the video, not sit on it (a 3D lid on the painted boiling pot was tried and removed). `lib/ghee3d.ts` plays chapter 6's `outro` in front of the video instead of on it: the shader's `uVeil` softens and dims the last frame, a glass jar rises, the brass ladle (`brass-ladle.glb`) tips a glossy gold stream into it as it fills (a tube along a falling arc that starts inside the bowl, rolls over the lip and thins as it falls; the stream model looked cut when stretched, so it is unused), with a soft mound and spreading rings where it lands, the green lid drops and twists shut and the label turns to the front as the shop rises. The jar is `ghee-jar.glb`, split at 0.83 of its height: the lid part drops and twists, the body is clipped at the ghee level (a clipping plane) so it fills from the bottom while a glass shell in code shows the empty part. The pot mouth is set in frame-box coordinates (`pour3d.mouth`), so it lands in the pot at any window size. Frames come from `lib/frame-store.ts`: one fetch queue (six at a time, chapters in order, each coarse-first: every 6th frame, then every 3rd, then the rest; a chapter on screen jumps the queue), kept as compressed Blobs, and only a window around the frame on screen is decoded with `createImageBitmap` (off the main thread, pre-flipped), the rest closed; they upload to four reusable textures (re-allocated when a frame's size changes). Without WebGL, or with reduced motion, the 2D canvas path draws the story.

The story follows "Composition of the story" in `design-system/README.md`: one continuous, borderless pinned stage (`components/Story.tsx`). Each chapter's frames fill the screen height with feathered edges melting into a blurred ambient copy of the same frame; scrims keep the cream text legible; an Anton title with a Tiro italic accent sits top-left, a note bottom-left and one big number bottom-right; a giant ghost word blends into the picture. Between chapters frames crossfade and text hands off; each chapter pushes in slowly; the story fades into the next section's field colour at the end. On top of the frames ride DOM elements (`lib/story-elements.ts`, shared with the prototype): title lines rise out of masks and leave upward (`--te`/`--tl`), callouts draw a line to a point in the frame (`callouts`, desktop only), particles per chapter (`lib/particles.ts`: dust, steam, stars, flecks, embers), a chapter rail on the right that fills as the story moves on, animated line-art sketches for chapters still waiting for video (`lib/scene-sketches.ts`, driven by `--p`), bridges (`lib/bridges.ts`, a chapter's `intro`/`outro`: vector hand-offs drawn over a held frame; currently switched off because the drawn pours looked cheap next to the video, waiting for pour clips made in Veo, prompts in `docs/image-prompts.md`), and the exit where the picture shrinks into a card while section 01 rises over the last 70vh. The sections after the story enter via `components/ScrollEffects.tsx` (GSAP `ScrollTrigger.batch` toggling `is-in` on elements tagged by `lib/reveals.ts`, plus scrubbed parallax). After editing any of those lib files run `node scripts/build-prototype.cjs`. Add a chapter by adding an entry to the `chapters` array in `app/page.tsx`. A chapter without `frames` shows a placeholder scene in its field colour labelled with `pending`; add `frames` once its video is extracted.

Video sources are 1280x720 (desktop) and 720x1280 (mobile), shown full height, so on large or retina screens they are upscaled. Regenerate at 1080p or upscale the videos before extracting frames for a sharper picture. Matching the last frame of one chapter to the first of the next makes the crossfades read as one camera move.

## Performance rules

- Nothing draws off screen: the story stage (`StoryGL.setActive`) and particles stop when the story section leaves the viewport; the shelf (`active` → `frameloop`) and Gauri stop when their sections do.
- The story draws only when something changed (scroll view, resize, pointer drift settling, a frame arriving for a chapter on screen, a pour playing). Gauri draws every frame while on screen, once warmed up.
- Per scroll frame, the story touches only chapters on screen (plus one last write as one leaves), and `--story-progress` is set on the header, not the document root.
- No `backdrop-filter` over anything that animates (it re-blurs every frame); use solid or translucent fills.
- DPR is capped at 1.5 for the R3F scenes; one shadow-casting light at most per scene, the rack does not cast.
- Frames: decoded off the main thread and only around the frame on screen (`lib/frame-store.ts`); phones load the cropped sets.
- `lib/story-gl.ts` (three.js, the pours) is imported on demand by `Story.tsx`, so the first bundle stays small (about 540 KB uncompressed, 174 KB sent); keep three out of statically imported modules. The story reads load progress through `useLoadReport` (stable functions), not `useLoadProgress`, so chapter 1's progress doesn't re-render it.
- No scene compiles shaders or uploads textures on the frame it first appears. React scenes put `<Warmup />` (`components/three/Warmup.tsx`) inside the Suspense with their models and keep `frameloop="never"` until it reports warm: compileAsync (parallel compile where the GPU has it), textures uploaded one per frame, then one hidden draw for shadow passes and hidden objects. The pours call `warmScene` (`lib/warm-scene.ts`) when their models load. The shelf, basket flight and Gauri mount with `mountEarly` (`lib/model-queue.ts`): in the first idle moment after the models download, off screen, so setup never lands mid-scroll. The basket flight's canvas stays mounted (idle) between flights. Avoid ContactShadows (a render pass and its own shaders); a soft textured plane does.
- Measure with `perf` style runs (CPU time per second of scrolling and idle) before and after a change.

## Rules

- People appear only as hands, arms or backs; no faces. The cow mascot (working name Gauri) keeps the same brown-and-white markings, curved horns and brass bell in every chapter.
- Hinglish (Roman script) for chapter titles and story lines; English for product, price and checkout text. No emoji, no exclamation marks.
- Every claim (calf feeds first, hand-churned, milk per jar, organic) is placeholder until confirmed true for a real farm. No health or medical claims.
- Accessibility: text contrast per the design system notes, visible focus rings, full keyboard use of the basket and checkout, reduced-motion fallback.

## App structure

- `app/layout.tsx`: fonts via `next/font` (Anton, Mukta, Tiro Devanagari Hindi italic), `tokens.css` + `globals.css`.
- `app/tokens.css`: GENERATED from `design-system/tokens.json` by `npm run tokens`. Don't edit by hand.
- `app/page.tsx`: preloader, header, the story (chapters 1 to 6: dawn, milking, slow boil, curd, bilona, ghee; all with video frames; the milk and gold pours have wider `seam`s), then sections 01 Process, 02 Dairy shelf (shop), 03 Lab report, 04 FAQ, the closing band, footer and the basket drawer.
- `components/SiteHeader.tsx`: full-width header, transparent with cream text over the story (lime progress line from `--story-progress`, set by Story), solid milk-white after it; links, a basket button that opens the drawer, and a Shop link.
- `lib/catalog.ts`: the product line, each tied to the chapter it is made in: A2 milk (glass bottle), matka dahi, white makkhan, masala chaas, bilona ghee (jar or dolchi) and paneer, with sizes and placeholder prices.
- `components/Basket.tsx` + `components/BasketDrawer.tsx`: basket context (add, quantities, open/close) and the drawer (steppers, total, checkout disabled until the backend).
- `components/sections/Shop.tsx`: section 02, the dairy shelf. Pinned for 380vh; ScrollTrigger writes progress into a ref the 3D scene reads. DOM on top: heading, a product list (the keyboard path), the "now passing" caption and the product card (sizes, price, add to basket); Esc puts the product back.
- `components/three/DairyShelf.tsx`: the R3F scene: a wooden rack against a lime-washed wall; products drop onto their slots one after another with a splash in their own colour, then the camera travels along the shelves; a picked product flies in an arc to the front of the camera with a bigger splash while the rack dims. `DairyModels.tsx`: procedural models of every pack with canvas-printed labels in the site's fonts. `Splashes.tsx`: instanced droplets and a crown ring.
- `components/sections/Process.tsx`, `LabReport.tsx`, `Faq.tsx`, `Closing.tsx`: the numbered content sections in the reference placement (big outlined numeral, title with italic accent, content), each on a field colour with rounded top edges overlapping the previous section.
- `components/SmoothScroll.tsx`: Lenis driven by the GSAP ticker, feeding ScrollTrigger; scroll is held until the preloader finishes.
- `components/Story.tsx`: the whole story as one pinned stage. One ScrollTrigger maps scroll to a story position; `lib/story-timeline.ts` (pure maths, unit-testable) returns per-chapter visibility, frame progress, text in/out, background mix, the boundary "breath" and the exit fade. Chapter 1 loads first and drives the preloader; later chapters load after it. Phones use the mobile frame set or crop the desktop set at `mobileFocusX`. Reduced motion renders each chapter as a still screen.
- `components/Preloader.tsx` + `components/LoadProgress.tsx`: the loading screen. `components/three/PreloaderPot.tsx` (WebGL, loaded after first paint): the clay handi seen from above turns slowly while a milk stream fills it with chapter 1's load progress; at 100% the stream breaks off and the clay lid drops on with a bounce, then the screen fades into the story. The flat SVG pot shows first and stays for reduced motion or without WebGL. `components/three/ClayPot.tsx` wraps the handi model and measures its inside so milk fills it at any level.
- Model loading (`lib/model-queue.ts`, `components/ModelPrefetch.tsx`): only the loading screen's pot and lid load with the page (the pot appears once warmed up, so it turns from its first frame) (preloaded from `app/layout.tsx`, and the pot's code starts at once, so the 3D pot shows directly; the flat SVG pot is a fallback after 2.5 s, or for no WebGL / reduced motion). Everything else waits for the loading screen to finish: the pours load their models via `afterLoadingScreen`, then `ModelPrefetch` downloads the rest one at a time in page order and imports the 3D scenes' code so `useGLTF.preload` parses them from cache. The shelf, basket and Gauri mount early via `mountEarly` (see Performance rules), each inside `ThreeGuard` (`components/three/ThreeGuard.tsx`): without WebGL, or if a scene throws, its fallback shows instead of the page crashing. Add any new model to `MODEL_ORDER`.
- `lib/frame-sequence.ts`: loads a numbered WebP sequence and draws frames on a canvas with cover scaling.
- `prototype/`: a dependency-free copy of the page that loads the app's own `tokens.css` and `globals.css` and a generated JS copy of `lib/story-timeline.ts`, for checking layouts without installing anything (`python3 -m http.server 8765` from the repo root, open /prototype/).

The app installs, type-checks and builds (`npm install && npm run build && npm start`) and was checked in headless Chromium with software WebGL. The `prototype/` copy predates the WebGL stage and still draws with 2D canvases.

## Status

- Done: story, design system, all six chapter videos (desktop), Next.js + GSAP + Lenis app built and running, WebGL story stage with shader transitions.
- Chapters 2 and 3 are in with desktop frames. Open question: both videos show the woman's face (chapter 3 in profile), which the "hands, arms or backs only" rule excludes; keep or regenerate is the owner's call.
- Content brief: Rosier Foods' A2 bilona ghee page (rosierfoods.com/collections/ghee) was the reference for the product range, the lab-testing story and the FAQ topics. Our copy, prices and brand are our own; don't copy their text, images or logo.
- The Process cards use frames from chapters 3, 5 and 6 (the boil, the churn, the kadhai); dedicated stills would be sharper.
- Pour clips (milk into the handi, ghee into the jar) to be made in Veo and joined into chapters 3 and 6 like the calf clip in chapter 2.
- Next: check the 3D ghee configurator on a real GPU; a vertical chapter 2 video; vertical videos for chapters 2 to 6 and 1080p versions; a basket drawer and checkout.
