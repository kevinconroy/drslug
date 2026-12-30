/* Made by tools/make_slug_poses.py from assets/variants-anim.js. Change that file, not this one.
   SLUG_POSES: { names, spec, keyframes }. js/poses.js uses them. */
(function (root) {
// Dr. Slug variant animation references.
// Principles (stick-figure / 2D game animation):
// - Anticipation before action, follow-through and overlapping action after.
// - Squash & stretch preserves volume; arcs, not linear paths.
// - Secondary motion lags the primary: eyestalks/tail trail the body.
// - Timing: ease-out on settles, ease-in on launches; holds read as thought.
// Each variant gets a loop spec: bob (px), squash (%), tilt (deg),
// period (s), plus a signature move. Applied via Web Animations API
// to a wrapper element; transform-origin at the foot (50% 92%).
const VARIANT_ANIM = {
  thinking:   {bob:3, squash:0.6, tilt:2.2, period:3.2, move:"tilt-hold"},
  cheer:      {bob:14,squash:2.4, tilt:1.5, period:1.1, move:"hop"},
  sad:        {bob:2, squash:0.4, tilt:-1.2,period:4.0, move:"sink"},
  nap:        {bob:4, squash:1.0, tilt:1.8, period:4.6, move:"sway"},
  surprised:  {bob:8, squash:1.8, tilt:0.8, period:1.6, move:"startle"},
  soot:       {bob:3, squash:0.8, tilt:1.4, period:2.8, move:"wobble"},
  goggles:    {bob:4, squash:0.8, tilt:1.0, period:2.4, move:"idle"},
  bowtie:     {bob:4, squash:0.8, tilt:1.2, period:2.4, move:"idle"},
  gradcap:    {bob:6, squash:1.2, tilt:1.6, period:2.0, move:"proud"},
  headphones: {bob:7, squash:1.4, tilt:2.6, period:1.4, move:"groove"},
  partyhat:   {bob:10,squash:2.0, tilt:2.0, period:1.2, move:"hop"},
  scarf:      {bob:4, squash:0.8, tilt:1.4, period:3.0, move:"sway"},
  beaker:     {bob:4, squash:0.8, tilt:1.0, period:2.6, move:"idle"},
  pipette:    {bob:3, squash:0.6, tilt:1.6, period:3.4, move:"tilt-hold"},
  clipboard:  {bob:3, squash:0.6, tilt:1.8, period:3.6, move:"tilt-hold"},
  magnifier:  {bob:4, squash:0.8, tilt:2.4, period:3.0, move:"scan"},
  molecule2:  {bob:5, squash:1.0, tilt:1.4, period:2.2, move:"proud"},
  pointer:    {bob:5, squash:1.0, tilt:1.8, period:1.8, move:"tap"},
  phstrip:    {bob:4, squash:0.8, tilt:2.0, period:3.0, move:"scan"},
  stopwatch:  {bob:3, squash:0.6, tilt:1.2, period:2.0, move:"tap"},
  wave:       {bob:6, squash:1.2, tilt:2.8, period:1.6, move:"rock"},
  reading:    {bob:3, squash:0.6, tilt:1.4, period:3.8, move:"tilt-hold"},
  thumbsup:   {bob:8, squash:1.6, tilt:1.2, period:1.5, move:"hop"},
  scratch:    {bob:3, squash:0.6, tilt:2.6, period:2.6, move:"wobble"},
  shrug:      {bob:7, squash:1.4, tilt:2.2, period:1.9, move:"rock"},
  bunsen:     {bob:3, squash:0.6, tilt:1.0, period:2.8, move:"idle"},
  box:        {bob:5, squash:1.6, tilt:1.2, period:2.2, move:"trudge"},
  point:      {bob:6, squash:1.2, tilt:1.0, period:1.4, move:"pulse"},
};
function keyframes(spec){
  const {bob,squash,tilt,move}=spec;
  const sq=1+squash/100, st=1-squash/100;
  const base=[
    {transform:`translateY(0) scale(${sq},${st}) rotate(0deg)`,offset:0},
    {transform:`translateY(${-bob}px) scale(${st},${sq}) rotate(${tilt}deg)`,offset:0.5},
    {transform:`translateY(0) scale(${sq},${st}) rotate(0deg)`,offset:1},
  ];
  if(move==="hop") return [
    {transform:`translateY(0) scale(${sq+0.02},${st-0.03})`,offset:0},            // anticipation crouch
    {transform:`translateY(${-bob*1.8}px) scale(${st},${sq+0.02}) rotate(${-tilt}deg)`,offset:0.35}, // launch stretch
    {transform:`translateY(${-bob}px) scale(1,1) rotate(${tilt}deg)`,offset:0.6}, // hang
    {transform:`translateY(0) scale(${sq+0.03},${st-0.04})`,offset:0.85},          // landing squash
    {transform:`translateY(0) scale(1,1)`,offset:1}];                              // settle
  if(move==="startle") return [
    {transform:"translateY(0) scale(1,1)",offset:0},
    {transform:`translateY(${-bob*1.6}px) scale(${st},${sq+0.03}) rotate(${-tilt*2}deg)`,offset:0.12},
    {transform:`translateY(0) scale(${sq+0.02},${st-0.02}) rotate(${tilt}deg)`,offset:0.3},
    {transform:"translateY(0) scale(1,1) rotate(0deg)",offset:0.55},
    {transform:"translateY(0) scale(1,1)",offset:1}];                              // long hold
  if(move==="tilt-hold") return [
    {transform:`rotate(${-tilt}deg) translateY(0)`,offset:0},
    {transform:`rotate(${-tilt}deg) translateY(${-bob*0.4}px)`,offset:0.35},      // hold = thinking
    {transform:`rotate(${tilt}deg) translateY(${-bob}px)`,offset:0.6},
    {transform:`rotate(${tilt}deg) translateY(${-bob*0.4}px)`,offset:0.9},
    {transform:`rotate(${-tilt}deg) translateY(0)`,offset:1}];
  if(move==="sink") return [
    {transform:"translateY(0) scale(1,1)",offset:0},
    {transform:`translateY(${bob*1.6}px) scale(${sq},${st-0.01}) rotate(${tilt}deg)`,offset:0.5},
    {transform:"translateY(0) scale(1,1)",offset:1}];
  if(move==="groove"||move==="rock") return [
    {transform:`rotate(${-tilt}deg) translateY(0)`,offset:0},
    {transform:`rotate(0deg) translateY(${-bob}px)`,offset:0.25},
    {transform:`rotate(${tilt}deg) translateY(0)`,offset:0.5},
    {transform:`rotate(0deg) translateY(${-bob}px)`,offset:0.75},
    {transform:`rotate(${-tilt}deg) translateY(0)`,offset:1}];
  if(move==="pulse"||move==="tap") return [
    {transform:"scale(1,1) translateY(0)",offset:0},
    {transform:`scale(${sq+0.01},${st}) translateY(${-bob*0.5}px)`,offset:0.2},
    {transform:"scale(1,1) translateY(0)",offset:0.4},
    {transform:`scale(${sq+0.01},${st}) translateY(${-bob*0.5}px)`,offset:0.6},
    {transform:"scale(1,1) translateY(0)",offset:1}];
  if(move==="trudge") return [
    {transform:`translateY(0) rotate(${-tilt}deg) scale(${sq},${st})`,offset:0},
    {transform:`translateY(${-bob*0.5}px) rotate(0deg)`,offset:0.25},
    {transform:`translateY(0) rotate(${tilt}deg) scale(${sq},${st})`,offset:0.5},
    {transform:`translateY(${-bob*0.5}px) rotate(0deg)`,offset:0.75},
    {transform:`translateY(0) rotate(${-tilt}deg) scale(${sq},${st})`,offset:1}];
  return base; // idle, sway, wobble, proud, scan: breathing bob with tilt lag
}
function animateVariant(el, name, {speed=1}={}){
  const spec=VARIANT_ANIM[name]; if(!spec) throw new Error("unknown variant "+name);
  el.style.transformOrigin="50% 92%";
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return el.animate(keyframes(spec),{duration:spec.period*1000/speed,iterations:Infinity,easing:"ease-in-out"});
}
  root.SLUG_POSES = { names: ['beaker', 'bowtie', 'box', 'bunsen', 'cheer', 'clipboard', 'goggles', 'gradcap', 'headphones', 'magnifier', 'molecule2', 'nap', 'partyhat', 'phstrip', 'pipette', 'point', 'pointer', 'reading', 'sad', 'scarf', 'scratch', 'shrug', 'soot', 'stopwatch', 'surprised', 'thinking', 'thumbsup', 'wave'], spec: VARIANT_ANIM, keyframes };
})(globalThis);
