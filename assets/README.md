# Dr. Slug assets

Dr. Slug is a yellow banana slug lab technician — round glasses, droopy
eyestalks, white lab coat, test tube rack in his lower hand, and a prop held
up high in the other. Default facing is right, on no background.

| File | What it is |
| --- | --- |
| `dr-slug.js` | Animation library. Rigged SVG + slug locomotion, no dependencies. |
| `dr-slug.svg` | Standalone rigged SVG (gentle idle animation built in). |
| `character-sheet.svg` / `.png` | Model sheet: hero pose, props, expressions, palette, movement notes. |
| `demo.html` | Interactive demo of the library. Open it in a browser. |
| `reference/` | Raster reference frames: transparent PNG per prop, animated GIF + WebP. |

## Using the animation library

```html
<div id="stage" style="position:relative;height:380px"></div>
<script type="module">
  import { createDrSlug } from "./assets/dr-slug.js";

  const slug = createDrSlug(document.querySelector("#stage"), {
    size: 300,        // px wide
    prop: "flask",    // flask | test-tube | beaker | molecule | textbook | pointer | banana | none
    patrol: true,     // glide back and forth across the stage
    speed: 46,        // average px/sec — he surges and rests like a slug
    followPointer: true,
  });

  slug.hold("molecule");   // swap the prop in his raised hand
  slug.glideTo(0.8);       // fraction of stage width (or px if > 1)
  slug.move(-1);           // head left;  slug.stop() to halt
  slug.patrol(true);       // resume patrolling
  slug.wave();
  slug.blink();
  slug.setMood("thinking"); // happy | thinking | surprised | sleepy
  slug.destroy();
</script>
```

He moves the way a real slug does: pedal waves ripple tail → head along his
foot, his body stretches forward, surges, contracts, and rests a beat before
the next stride. Eyestalks lag and spring against the acceleration, the coat
and rack counter-bob, liquid sloshes against the surge, and a slime trail
fades behind him. At idle he breathes, blinks, and looks around.

`prefers-reduced-motion` is honored: no automatic movement.

## Palette

Slug yellow `#FFC61A` · highlight `#FFD94D` · shade `#F0A500` ·
lab coat `#FFFFFF` · coat shade `#DCE9F2` · teal shirt `#20798C` ·
flask blue `#25A9E0` · outline `#1B1B1B`
