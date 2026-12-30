# Dr. Slug assets

Dr. Slug is a yellow banana slug lab technician — round glasses, droopy
eyestalks, white lab coat, test tube rack in his lower hand, and a prop held
up high in the other. Default facing is right, on no background.

The SVG artwork is a vector trace of the PNG reference frames, verified by
rendering the SVG and comparing it against the PNG side by side (light and
dark backgrounds, full figure and detail crops). At rest, the JS library
renders that traced SVG untransformed, so its static pose matches the PNG.

| File | What it is |
| --- | --- |
| `dr-slug.svg` | Static hero pose: flask + test tube rack, with his long banana tail drawn out to the left (clean flat-colour retrace; viewBox `-505 0 1403 1475`, body in the same 0–898 coordinates as the other poses). |
| `dr-slug-test-tube.svg` | Static pose holding a green test tube. |
| `dr-slug-molecule.svg` | Static pose holding a molecule model. |
| `dr-slug-textbook.svg` | Static pose holding an open chemistry textbook. |
| `dr-slug.js` | Animation library: renders the traced poses, animates slug locomotion. |
| `character-sheet.svg` / `.png` | Model sheet: hero pose, prop poses, details, palette, movement notes. |
| `demo.html` | Interactive demo of the library. Serve over http and open it. |
| `rig.html` | Animation test bench for the game's own rigged slug (`js/slug.js`): crawl, hop, wave, cheer, sad and nap, with slow motion, pause and frame stepping, an 8-frame crawl strip with onion skin, and live previews at game sizes. Serve the repo root over http and open `/assets/rig.html`. |
| `reference/` | Raster reference frames: transparent PNG per prop, animated GIF + WebP. |

## Using the animation library

```html
<div id="stage" style="position:relative;height:420px"></div>
<script type="module">
  import { createDrSlug } from "./assets/dr-slug.js";

  const slug = createDrSlug(document.querySelector("#stage"), {
    size: 260,        // px wide in the flask pose; height follows
    prop: "flask",    // flask | test-tube | molecule | textbook
    patrol: true,     // glide back and forth across the stage
    speed: 46,        // average px/sec — he surges and rests like a slug
    // assetBase: "./assets/",  // where the dr-slug*.svg poses live;
    // defaults to the folder this module was loaded from
  });

  await slug.ready;        // initial pose loaded and rendered
  slug.hold("molecule");   // swap the traced pose
  slug.glideTo(0.8);       // fraction of stage width (or px if > 1)
  slug.move(-1);           // head left;  slug.stop() to halt
  slug.patrol(true);       // resume patrolling
  slug.wave();             // happy bounce-tilt
  slug.destroy();
</script>
```

The poses are fetched as SVG files, so serve the page over http (opening
`demo.html` as a `file://` page may block the fetch).

In the flask pose the tail is part of the drawing, so his footprint (and
`glideTo`/patrol bounds) runs from the tail tip to the flask; turning around
mirrors him in place, tail trailing behind.

He moves the way a real slug does: pedal-wave surges — stretch forward,
surge, contract, rest — with whole-body lean and bob, a soft shadow, and a
fading slime trail. Turning around mirrors the artwork, name tag included.
`prefers-reduced-motion` is honored: no automatic movement.

## Palette

Slug yellow `#FFC61A` · highlight `#FFD94D` · shade `#F0A500` ·
lab coat `#FFFFFF` · coat shade `#DCE9F2` · teal shirt `#20798C` ·
flask blue `#25A9E0` · outline `#1B1B1B`
