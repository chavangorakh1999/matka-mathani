# Product model prompts (image → GLB)

These replace the procedural packs in `components/three/DairyModels.tsx`. Generate one image per product, then turn it into a GLB with an image-to-3D tool (Meshy, Tripo, Rodin, Hunyuan3D).

## Rules for images that convert well

- One object, whole, centred, nothing cropped. Three-quarter view from slightly above.
- Plain light grey background, soft even studio light, no cast shadows, no props, no hands.
- **No text or logos on the pack.** Generators smear lettering; the site adds the printed labels itself.
- Glass becomes opaque in most generators, so the prompts describe what is *inside* clearly (white milk, golden ghee). The site can make a glass shell clear again if the GLB keeps it as a separate mesh.

Shared style (already included in each prompt): *stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.*

## Prompts

**milk-bottle.glb**
```
A 1 litre glass milk bottle full of fresh white milk, rounded shoulders and a short neck, a dark green metal cap, a plain cream paper label band around the middle with no text. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**dahi-matka.glb**
```
A small round unglazed terracotta clay pot (matka) of set curd, its mouth covered with white muslin cloth tied with a thin jute string, two thin cream painted rings around the belly, a small blank paper tag hanging from the string. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**makkhan-dish.glb**
```
A shallow round terracotta clay dish lined with a fresh green banana leaf, holding a soft dome of pale yellow white butter with a spoon swirl on top. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**chaas-bottle.glb**
```
A short wide glass bottle of pale creamy buttermilk with small flecks of green mint and roasted cumin floating in it, a cream screw cap, a plain cream paper label band with no text. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**ghee-jar.glb**
```
A round glass jar filled with clear golden ghee with a slightly grainy texture, a dark green screw lid, a plain cream paper label band around the middle with no text. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**ghee-dolchi.glb**
```
A traditional Indian polished stainless steel milk can (dolchi) with a domed lid, a small round knob on top, two rolled rings around the body and a curved wire carrying handle, soft reflections. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**paneer-board.glb**
```
A fresh block of soft white paneer with faint muslin cloth texture pressed into its surface, sitting on a folded piece of muslin on a small rectangular wooden board. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**rack.glb** (optional, the shelf itself)
```
A rustic three-shelf wooden kitchen rack, dark sheesham wood with visible grain, square posts, each shelf with a thin front lip, slightly worn edges, empty shelves. Stylised realistic 3D render, warm natural tones, gentle studio light, plain light grey background, centred, straight front view slightly from above, whole object visible, no text, no shadow.
```

## Export settings

- GLB with PBR textures, 1024–2048 px, about 20k–60k triangles per product (the rack can be lighter).
- Any scale and orientation: the site centres each model, stands it on its base and scales it to the shelf.
- Save as `public/models/<name>.glb` with the names above, or send the files and they will be placed.

## Animation assets

Generated models come out as one static mesh, so anything that moves on its own is asked for as a separate file (the lid apart from the pot, the churner apart from the matka). The site animates them with transforms, physics-like easing and the splash system; no rigging is needed.

**brass-bucket.glb**: pours milk into the handi between chapters 2 and 3 (tilt, pour stream and splash in WebGL).
```
A traditional Indian brass milk bucket (balti) with a rounded body, a rolled rim and a curved brass handle, warm polished brass with soft reflections, empty. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**clay-handi.glb** and **clay-handi-lid.glb**: the boiling pot; the lid drops on, rattles with the boil and lifts off in a puff of steam.
```
A round terracotta cooking pot (handi) with a wide belly and a short flared rim, unglazed clay with a slightly sooty base, empty, no lid. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```
```
A shallow domed terracotta lid for a clay pot with a small round knob on top, unglazed clay. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**mathani.glb**: the wooden churner; spins back and forth as a scroll indicator through the Process section and churns in the preloader.
```
A traditional Indian wooden butter churner (mathani): a long smooth wooden rod with a carved star-shaped churning head with four blades at the bottom and a rounded knob at the top, light wood with visible grain. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, side view slightly from above, whole object visible, no text, no logo, no shadow.
```

**brass-ladle.glb**: dips into the ghee and pours it into the jar at the end of the story, then hands over to the shelf.
```
A long brass ladle with a deep round bowl and a slim curved handle, warm polished brass, empty. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**milk-crown-splash.glb**: a sculpted milk splash crown; bursts up and settles wherever a product lands or a pour hits (scaled in, then shrunk and faded, alongside the droplets).
```
A frozen splash of white milk: a crown of liquid rising from a shallow pool with droplets on the tips, smooth glossy liquid, isolated. Stylised realistic 3D render, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no shadow.
```

**ghee-pour-stream.glb**: a thick golden stream with a twist, stretched along the pour from ladle to jar.
```
A thick glossy stream of golden liquid ghee falling straight down with a gentle twist and a small coil where it lands, smooth translucent golden liquid, isolated. Stylised realistic 3D render, gentle studio light, plain light grey background, centred, side view, whole object visible, no text, no shadow.
```

**wicker-basket.glb**: the basket in the header; when something is added, a small copy of the product arcs into it with a splash and the basket bounces.
```
A small round woven wicker shopping basket with a curved handle, natural cane colour, empty. Stylised realistic 3D product render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view from slightly above, whole object visible, no text, no logo, no shadow.
```

**gauri.glb**: the cow mascot for the closing band and the empty basket; turns her head to follow the pointer (whole-model turns, ear and tail wiggles need separate parts or a rig).
```
A friendly stylised brown and white Indian cow with curved horns and a small brass bell on a red cord around her neck, standing, calm expression, rounded soft shapes like an animated film character. Stylised 3D character render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, three-quarter view, whole body visible, no text, no shadow.
```

## Real sizes (mm)

Approximate real-world sizes so the models sit at the right scale against each other. The site scales each model to these heights, so the generator's own units don't matter; if the tool asks, use millimetres.

| File | Size (mm) | Smaller pack |
| --- | --- | --- |
| milk-bottle.glb (1 L) | 255 tall, 90 diameter, cap 42 | 500 ml: 200 × 72 |
| dahi-matka.glb (1 kg) | 120 tall, 140 belly, 90 mouth | 400 g: 95 × 110 |
| makkhan-dish.glb (500 g) | 150 diameter, 70 tall with butter | 200 g: 120 × 55 |
| chaas-bottle.glb (1 L) | 220 tall, 95 diameter | 250 ml: 140 × 62 |
| ghee-jar.glb (1 L) | 160 tall, 110 diameter, lid 85 | 500 ml: 125 × 90; 250 ml: 100 × 72 |
| ghee-dolchi.glb (1 L) | 170 tall without handle, 120 diameter | 2 L: 210 × 140; 5 L: 290 × 190 |
| paneer-board.glb (500 g) | block 120 × 90 × 45, board 180 × 130 × 15 | 200 g block: 90 × 70 × 35 |
| rack.glb | 1000 wide, 1200 tall, 300 deep, shelves 400 apart | |
| brass-bucket.glb (5 L) | 200 tall, 230 rim diameter, handle up 350 overall | |
| clay-handi.glb | 180 tall, 260 belly, 170 mouth | |
| clay-handi-lid.glb | 185 diameter, 50 tall with knob | |
| mathani.glb | 900 long, head 90 diameter, rod 30 | |
| brass-ladle.glb | 380 long, bowl 85 diameter, 40 deep | |
| milk-crown-splash.glb | 120 diameter, 90 tall | |
| ghee-pour-stream.glb | 250 long, 12 thick | |
| wicker-basket.glb | 280 diameter, 160 tall, 300 with handle | |
| gauri.glb | 1300 tall at the shoulder, 2100 long, 600 wide | |

## Characters and hands for the live 3D chapters

These are for the story chapters rebuilt as live 3D (`lib/live/`). Generate in Tripo (image to 3D), then rig in Tripo where noted and export **GLB with animations**. Same style as Gauri: *stylised realistic 3D character render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, whole body visible, no text, no shadow.* People appear only as hands and arms (site rule), never a face.

**Rigging rule of thumb:** generate characters in a neutral standing pose: legs straight and a little apart, all four hooves on the ground, head level, mouth closed, ears out to the sides, tail hanging clear of the legs. Rigging tools place joints far more reliably from that pose than from a walking or turned one.

**gauri-rigged.glb** (from the existing `gauri.glb`, or its original full-quality Tripo file): rig as a four-legged animal and add whichever four-legged animations Tripo offers. Chapter 1 needs her waking: head down or lying, lifting the head, turning to look at the camera; also idle (breathing, tail flick, ear flick), walk, and grazing (head down). Real size about 2.2 m nose to tail, 1.4 m at the shoulder.

**calf.glb** (chapter 2: the calf drinks first)
```
A young Indian calf (bachhda), a few weeks old, the same brown-and-white patched coat as an adult Gir-style cow, soft big eyes, small budding horns, long legs, a thin red cord with a tiny brass bell around the neck, standing in a neutral pose with straight legs slightly apart, head level, mouth closed, tail hanging clear of the legs. Stylised realistic 3D character render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, whole body visible, no text, no shadow.
```
Rig like Gauri; animations: idle, walk, head down (to drink), tail flick. Real size about 1.1 m long, 0.8 m at the shoulder.

**hands-milking.glb** (chapter 2: the milking, hands only)
```
A pair of a woman's forearms and hands, warm brown skin, thin red and gold glass bangles on both wrists, the edge of a printed cotton sleeve at the elbows, both hands held forward and slightly curled as if gently gripping, palms facing each other, cut cleanly just above the elbows, no body, no face, no shoulders. Stylised realistic 3D render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, whole object visible, no text, no shadow.
```
No rig needed: the scene moves the pair as a whole and alternates the two hands. Real size about 0.45 m elbow to fingertip.

**hands-churning.glb** (chapter 5: pulling the mathani's rope, hands only)
```
A pair of a woman's forearms and hands, warm brown skin, thin red and gold glass bangles, the edge of a printed cotton sleeve at the elbows, each hand closed around a thick jute rope held horizontally between them, cut cleanly just above the elbows, no body, no face. Stylised realistic 3D render, soft clay-like surfaces, warm natural tones, gentle studio light, plain light grey background, centred, whole object visible, no text, no shadow.
```
