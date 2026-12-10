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
