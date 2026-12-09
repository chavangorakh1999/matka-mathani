Matka & Mathani is a concept dairy brand: milk set into curd in an earthen pot, hand-churned with a wooden churner (the bilona method), and turned into ghee, butter, curd, buttermilk and paneer. The website is a scroll-driven story from dawn in the fields to ghee in a jar, ending in a shop. The look is a fresh morning on the farm: milk-white pages on a soft sage frame, a deep field green (`khet`) as the brand colour, and a bright grass `lime` for highlights. Clean sans-serif type, rounded image cards and small tiles that state one fact each.

## Content fundamentals

- Headings are two short lines that end in a full stop: "Taaza har roz." / "Seedha gaon se." Keep them under five words a line.
- Chapter titles and headings are Hinglish in Roman script; product details, prices and checkout are plain English.
- Feature tiles state one fact with a short title and one sentence: "Set in clay" / "Every pot of curd rests overnight in an earthen matka."
- Speak as the household making the food: "we set the curd at night", not "our facility". Address the visitor as "you".
- Product names in sentence case: "Bilona ghee", "Matka curd", "White butter". Pack facts as "250 ml · glass jar".
- No exclamation marks, no urgency, no emoji.
- Claims ("organic", "hormone free", "within 30 km") only if true for the real farm. No health or medical claims without proof.

## Visual foundations

**Colour.**
- The site sits on a `sage` frame; the page itself is a large card in `surface` with `radius-xl` corners. Sections alternate `surface` and `surface-alt`.
- Text in `ink`, secondary text in `ink-muted`.
- `khet` is the brand: primary buttons, the selected product card's border, dark feature tiles, links. Text on it is `on-khet`.
- `lime` is the highlight: secondary buttons ("Shop now" on a photo), light feature tiles, price tags and badges. Text on it is `on-lime` (green). Never use lime as text on a light surface.
- Alternate dark (`khet`) and light (`lime`) feature tiles in a staggered column.
- `matka` belongs to the pot, curd and butter; `ghee` only to ghee. Neither is ever a button.
- The Night theme is for the curd-setting chapter and the footer.
- Each scroll chapter sits on its own saturated field: `field-dawn`, `field-milk`, `field-clay`, `field-night`, `field-lime`, `field-butter`, `field-ghee`, with `on-field-*` for titles and numbers and `on-field-*-muted` for narration and labels. The change of field between chapters is part of the story: dawn peach, milk white, fire clay, night green, churn lime, butter yellow, ghee gold.
- Keyboard focus: a 2px solid `focus-ring` outline with a 2px offset.

**Type.**
- Anton (`poster` family) for the loud layer only: the chapter's giant ghost word (`ghost-word`), uppercase chapter titles (`poster-title`) and big numbers (`stat`).
- Tiro Devanagari Hindi italic (`accent`) for the soft half of each title, set right under the poster lines: "HAR SUBAH" / *yahan se shuru hoti hai*. Loud plus soft in one title is the signature.
- Mukta for everything else: headings in medium weight (500) with tight tracking (`display-xl`, `display-lg`, `heading`), `title` and `label` in 600, body in 400.
- The single exception is `narration`: story lines under chapter titles in Tiro Devanagari Hindi italic. That serif voice appears nowhere else.
- Load from Google Fonts: Anton; Mukta 400, 500, 600; Tiro Devanagari Hindi italic.

**Spacing and shape.**
- 4px steps (`space-1` to `space-10`); desktop margins `space-8`, mobile `space-4`.
- Generous rounded corners: page card `radius-xl`, product cards and story images `radius-lg`, feature tiles `radius-md`, tags `radius-sm`. Buttons, nav and the round arrow buttons are pills.
- Flat surfaces. `shadow-float` only for callouts floating over an image and for a product being dragged.

**Imagery.** Stylised 3D illustration with a soft, sunlit, fresh-farm feel: green fields, white milk, clay pots, morning light from the left. Product cards are full-bleed images with the name in white over a soft dark fade at the bottom. Hands, arms and backs only, no faces. The cow (working name Gauri) keeps the same brown-and-white markings and brass bell everywhere.

**Motion.** Scroll drives the story: image sequences on a canvas, counters that tick, layers drifting. Slow ease-out (600-900 ms); nothing bounces. With reduced motion, show stills.

## Composition of a scroll chapter

Every chapter uses the same layered stage, back to front:

1. **Field:** a full-bleed `field-*` colour. No photos or video edge to edge.
2. **Ghost word:** one giant uppercase word in `ghost-word`, outlined (1.5px stroke in `on-field-*` at about 30% opacity, no fill), centred behind the scene and bleeding off both edges. It drifts sideways a little as you scroll. Words: SUBAH, DOODH, AANCH, RAAT, MATHANI, MAKKHAN, GHEE.
3. **Scene window:** the chapter's frame sequence inside a rounded window (`radius-lg`) at its own aspect ratio, never cropped or stretched: 16:9 up to 1120px wide on desktop, 9:16 up to 88% of the width on phones. It grows from 86% to 100% scale as the chapter enters, so the video is never shown larger than its source.
4. **Title:** top-left of the stage, above or overlapping the window's top-left corner: `micro` eyebrow, `poster-title` lines, `accent` line.
5. **Corners:** bottom-left, a `micro` label with time and place plus one sentence of `narration`; bottom-right, one `stat` with its unit and an italic caption. Keep all corner text on the field, never over the video.
6. **Edges:** everything aligns to the same page margin (`space-8` desktop, `space-4` mobile); the centre belongs to the scene.

Motion per chapter: the window scales in and the frames scrub; the ghost word drifts; the title lines rise in one after another; corner text fades in last. One idea per chapter; never two titles.

## Iconography

Simple filled glyphs (leaf, clay pot, milk drop, location pin, delivery van) in `khet` set inside a round lime badge on light tiles, or `lime` glyphs inside a dark badge on khet tiles. Interface icons (cart, plus, arrows, close) are 24px line icons with a 1.75px stroke. There is no logo yet: set "Matka & Mathani" in Mukta 600 until one is designed.

## Components

- **Button**: pills; `khet` primary, `lime` secondary for actions over images, round arrow buttons for carousels.
- **ProductCard**: a full-bleed image card with the name over it; the selected card gets a `khet` border, a lime price tag and an add button.
- **FeatureTile**: one fact with an icon badge, title and sentence, in dark (`khet`) or light (`lime`).
- **ChapterTitle**: eyebrow, Mukta display title and serif narration over each scroll chapter.
- **Counter**: a large scroll-driven number with a short label.
