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
| 1 | Dawn at the gaushala | Sunrise over fields, the clay-tile shed, Gauri wakes and lifts her head, birds cross the sky | Frame sequence scrubbed by scroll | "Har subah yahan se shuru hoti hai." |
| 2 | The milking | The calf with its mother first; then a brass bucket filling (the milking itself is never shown) | Bucket fill stages; a litre counter ticks up | "Pehle bachhde ka hissa." (calf first) |
| 3 | The slow boil | A clay pot on a wood-fired chulha; malai forms on top | Flames rise, steam curls, the malai layer thickens | "Dheemi aanch, poora swaad." |
| 4 | Setting the curd | Warm milk into a matka, a spoon of old curd, a cloth tied over it | Night passes with scroll: moon and stars move, a clock runs 10 pm to 6 am (Night theme) | "Ek raat ka intezaar." |
| 5 | The churn | A wooden churner with a rope turns in the matka | Drag left and right to churn (or scroll); a churn counter rises; butter appears | "Haath se, dhyaan se." |
| 6 | Makkhan | White butter lifted out; buttermilk left behind | Butter rises toward the camera; a buttermilk glass slides in | "Ye hai asli makkhan." |
| 7 | Golden ghee | Butter melting in an iron kadhai, white turning to gold | Colour shift with scroll; a counter shows milk per jar (real figure only) | "Sabr ka sona." |
| 8 | Paneer (side path) | Milk curdling with lemon, pressed in muslin under a stone | Press the stone down with scroll | "Aur thoda sa paneer." |
| 9 | The line-up | All products in a row | Product cards, carousel | "Ek gaon, paanch cheezein." |
| 10 | Footer | A sleepy village at night, a lantern, big wordmark (Night theme) | Newsletter and subscription signup | "Kal subah, taaza." |

**Signature moment:** chapter 5's hands-on churn, the scene people will screen-record and share.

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
