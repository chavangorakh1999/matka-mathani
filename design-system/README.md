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
- Keyboard focus: a 2px solid `focus-ring` outline with a 2px offset.

**Type.**
- Mukta for everything: headings in medium weight (500) with tight tracking (`display-xl`, `display-lg`, `heading`), `title` and `label` in 600, body in 400.
- The single exception is `narration`: story lines under chapter titles in Tiro Devanagari Hindi italic. That serif voice appears nowhere else.
- Load from Google Fonts: Mukta 400, 500, 600; Tiro Devanagari Hindi italic.

**Spacing and shape.**
- 4px steps (`space-1` to `space-10`); desktop margins `space-8`, mobile `space-4`.
- Generous rounded corners: page card `radius-xl`, product cards and story images `radius-lg`, feature tiles `radius-md`, tags `radius-sm`. Buttons, nav and the round arrow buttons are pills.
- Flat surfaces. `shadow-float` only for callouts floating over an image and for a product being dragged.

**Imagery.** Stylised 3D illustration with a soft, sunlit, fresh-farm feel: green fields, white milk, clay pots, morning light from the left. Product cards are full-bleed images with the name in white over a soft dark fade at the bottom. Hands, arms and backs only, no faces. The cow (working name Gauri) keeps the same brown-and-white markings and brass bell everywhere.

**Motion.** Scroll drives the story: image sequences on a canvas, counters that tick, layers drifting. Slow ease-out (600-900 ms); nothing bounces. With reduced motion, show stills.

## Iconography

Simple filled glyphs (leaf, clay pot, milk drop, location pin, delivery van) in `khet` set inside a round lime badge on light tiles, or `lime` glyphs inside a dark badge on khet tiles. Interface icons (cart, plus, arrows, close) are 24px line icons with a 1.75px stroke. There is no logo yet: set "Matka & Mathani" in Mukta 600 until one is designed.

## Components

- **Button**: pills; `khet` primary, `lime` secondary for actions over images, round arrow buttons for carousels.
- **ProductCard**: a full-bleed image card with the name over it; the selected card gets a `khet` border, a lime price tag and an add button.
- **FeatureTile**: one fact with an icon badge, title and sentence, in dark (`khet`) or light (`lime`).
- **ChapterTitle**: eyebrow, Mukta display title and serif narration over each scroll chapter.
- **Counter**: a large scroll-driven number with a short label.
