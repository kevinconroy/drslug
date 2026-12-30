# Dr. Slug variant animation references

Each variant SVG in this folder has a loop spec in
`assets/variants-anim.js` (`VARIANT_ANIM`) and a live reference on
`assets/variants-anim.html`. Specs follow stick-figure / 2D game
animation practice:

- **Anticipation** before action (crouch before the cheer hop,
  gather before the startle), **follow-through** after (landing
  squash, settle), **overlapping action** (tilt lags the bob).
- **Squash & stretch** with volume preserved, transform origin at
  the foot so the tail stays planted.
- **Arcs**: rotation is coupled to vertical motion, never linear.
- **Timing**: ease-in-out loops; holds (thinking, reading,
  clipboard) read as thought; long rests after startle/surprise.
- **Secondary motion**: in the full JS library the eyestalks and
  tail are spring chains lagging the body; these reference loops
  encode the body timing those chains should follow.
- `prefers-reduced-motion` disables all loops.

Signature moves: hop (cheer, partyhat, thumbsup), startle
(surprised), sink (sad), sway (nap, scarf), groove (headphones),
rock (wave, shrug), tilt-hold (thinking, reading, clipboard,
pipette), scan (magnifier, phstrip), tap (pointer, stopwatch),
pulse (point), trudge (box), wobble (soot, scratch), proud
(gradcap, molecule2), idle breathing (goggles, bowtie, beaker,
bunsen).
