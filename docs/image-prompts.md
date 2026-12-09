# Image and video prompts

Generated with Gemini (images) and Veo (video). Generate a master scene first, then reuse it (and the chapter 1 cow) as the reference for everything else so the style and Gauri stay consistent.

## Style line (in every prompt)

> Stylised 3D illustration, soft rounded shapes, gentle animated-film look, smooth matte clay-like textures, warm light from the left, soft shadows, cosy and nostalgic, not photorealistic. No text.

Add "Wide 16:9 landscape format." for desktop or "Tall 9:16 vertical format." for mobile. Gemini cannot output transparency: ask for "a plain solid pure white background" (or light grey for misty layers) and remove it afterwards.

## Character reference: Gauri

A cute, gentle brown-and-white desi cow with small curved horns and a brass bell on a beaded cotton rope. Same markings in every scene. Upload `assets/video` chapter 1 stills as the reference.

## Chapter 1: Dawn at the gaushala (done)

Master scene:

```
Create a stylised 3D illustration of an Indian village cowshed (gaushala) at dawn. A cute, gentle brown-and-white desi cow with small curved horns and a brass bell on a cotton rope stands beside a mud-walled shed with a clay-tile roof, lifting her head toward a big glowing rising sun. Soft rounded hills, a few round neem trees, green fields with wisps of morning mist, hay on the ground. Colour palette: terracotta, clay brown, cream, soft gold and leaf green. Soft rounded shapes, gentle animated-film look, smooth matte clay-like textures, warm golden-hour light from the left, soft shadows, cosy and nostalgic, not photorealistic. No people, no text. Wide 16:9 landscape format.
```

Motion (Veo), from the master image:

```
Animate this scene: the cow slowly wakes, lifts her head toward the sunrise, ears wiggle gently, the bell swings a little, birds cross the sky; at the end she turns her head and looks gently at the camera. The calf stays lying in the same place the whole time. Nothing appears or disappears. Static camera, smooth gentle animated-film motion, about 10 seconds.
```

## Chapter 2: The milking (next)

Show it indirectly; the filters reject the act itself. Start a new chat after any refusal.

Calf first:

```
Same cowshed and style. A cute calf stands beside its mother, tail wagging, while the mother cow lovingly licks the calf's head. Wholesome, warm family moment. No people, no text.
```

Morning in the shed:

```
Stylised 3D illustration of a cosy mud-walled village cowshed in the early morning. Golden sunlight pours through an open wooden door on the left, with dust sparkling in the light. A cute brown-and-white cow happily eats hay from a clay trough. A small playful calf hops beside her. In front, a shiny brass bucket full to the top with froth sits on a small wooden stool, glowing in a sunbeam. Straw on the floor, a wooden post, a hanging lantern. No people, no text.
```

Carrying it out (links to chapter 3):

```
Same cowshed and style. A village woman in a simple saree, seen only from behind, walks out through the sunlit doorway carrying a shiny brass bucket. The cow and calf watch her calmly. No text.
```

Bucket fill stages (for the litre counter): the same brass bucket at the same angle, empty, one-third, two-thirds and full with froth, on plain white.

## Words to avoid

"udder", "teats", "nursing", "drinking from its mother", "hands milking", "milk stream", "white liquid falling", "nuzzling" near the body.

## Frames from a finished video

```
ffmpeg -i chapterN-desktop.mp4 -vf fps=12 -c:v libwebp -quality 62 -compression_level 6 public/frames/chN-desktop/frame_%03d.webp
ffmpeg -i chapterN-mobile.mp4  -vf fps=12 -c:v libwebp -quality 62 -compression_level 6 public/frames/chN-mobile/frame_%03d.webp
```
