# Matka & Mathani: concept and story

A scroll-driven site that follows milk from the cow to the earthen pot to the finished product, ending in a shop. Visual rules now live in `../design-system/` and override anything older.

## Concept

The brand sells slow, traditional dairy: milk set into curd in an earthen pot, hand-churned with a wooden churner (the bilona method), and turned into butter, ghee, buttermilk and paneer. The site makes the visitor feel a morning on the farm, then buy.

- **Working name:** Matka & Mathani (earthen pot and wooden churner). Other options considered: Bilona House, Gau Ghar, Doodh Dhara, Mitti Dairy. Check trademarks before any real use.
- **Promise:** "Jaise dadi banati thi" (the way grandmother made it): slow, by hand, nothing hurried.
- **Tone:** calm and sensory, short lines, Hinglish in titles, English for product details. Optional soft morning sounds (bells, the churn) with a mute toggle.

## The story

One day and one night, from dawn at the cowshed to ghee in a jar. Each chapter is one full-screen scene; scroll position drives the animation.

| # | Chapter | What the visitor sees | Scroll / interaction | On-screen text |
| --- | --- | --- | --- | --- |
| 0 | Preloader | A small earthen pot fills with milk from 0 to 100% | Load progress | "Subah ho rahi hai..." |
| 1 | Dawn at the gaushala | Sunrise over fields, the clay-tile shed, Gauri wakes and lifts her head | Frame sequence scrubbed by scroll | "Har subah yahan se shuru hoti hai." |
| 2 | The milking | The calf with its mother first; then the brass bucket fills | A litre counter ticks up | "Pehle bachhde ka hissa." |
| 3 | The slow boil | The milk in a clay handi on a wood-fired chulha; malai forms on top | Flames rise, steam curls, the malai thickens | "Dheemi aanch, poora swaad." |
| 4 | Setting the curd | The warm milk into a matka, a spoon of old curd, a cloth tied over it; the night passes | Moon and stars move, an hours counter runs (night field) | "Ek raat ka intezaar." |
| 5 | The bilona | A wooden mathani turned with a rope in the matka; white makkhan rises, chaas stays below | A churn counter rises (later: drag to churn) | "Haath se, dhyaan se." |
| 6 | Golden ghee | The makkhan melting in an iron kadhai, white turning to gold | Colour shift with scroll; milk-per-litre figure | "Sabr ka sona." |
| — | Shop | Sections after the story: process, ghee configurator, lab report, FAQ, closing band | | |

The order is the bilona method itself: milk, boil, curd, churn to makkhan, heat to ghee. Each chapter's last frame should match the next chapter's first so the crossfades read as one camera move. Paneer and buttermilk can come back later as side paths in the shop.

**Signature moment:** chapter 5's churn (the bilona), the scene people will screen-record and share.

## Shop and interactions

| Product | Story link | Pack |
| --- | --- | --- |
| Bilona ghee | Chapter 7 | Glass jar, 250 ml / 500 ml / 1 L |
| White butter (makkhan) | Chapter 6 | Clay cup, 200 g |
| Matka curd (dahi) | Chapter 4 | Small earthen pot, 400 g |
| Buttermilk (chaas) | Chapter 6 | Glass bottle, 500 ml |
| Malai paneer | Chapter 8 | Wrapped in leaf, 200 g |

- **Fill your matka basket:** drag products into a basket; three or more unlock a discount.
- **Morning subscription:** pick daily items and delivery days; pause or skip any day.
- **"Is jar ki kahani" (this jar's story):** a QR code on each jar opens a batch page (farm, churn date, care notes). Could draw on Pashupaalak herd and milk records.
- **Cart and checkout:** Razorpay, pincode check, order tracking.

**Backend scope:** catalogue, basket discount rule, subscriptions with skip and pause, batch records for QR pages, orders and payments, newsletter.

## Build notes

- Stills: AI-generated, background removed where needed, WebP or AVIF.
- Motion: a short AI video per scene, split into ~120 WebP frames with ffmpeg (`fps=12`), scrubbed on a canvas. Separate desktop (16:9) and mobile (9:16) sets.
- The churn: a frame sequence mapped to drag distance.
- Preloader: an SVG pot with a GSAP fill.
- Performance: lazy-load each chapter's frames; reduced-motion shows stills.
- Honest claims: everything is placeholder until true for a real farm; no health claims.
