/* What Dr. Slug does when he isn't racing you. He stays in his spot: he blinks, waves now and then, and dozes off if nobody has touched anything for a while.
   When you get something right, he dances. He never walks across while you think. That was stressful.
     IDLE.tick(dt, { calm, quiet })   once per frame. quiet: don't start anything new (a drag, an open dialog)
     IDLE.dance(big, calm)            you got one right. big: you finished the whole problem */
(function (root) {
  const rnd = (a, b) => a + Math.random() * (b - a), SLEEPY = 75, S = () => root.SLUG; let wait = 14, awake = 0, asleep = false, last = '', show = null;
  function wake() { awake = 0; if (asleep) { asleep = false; S().mood(''); wait = 8; } }
  function tick(dt, { calm, quiet } = {}) {
    S().rest(); if (calm) return; awake += dt; if (awake > SLEEPY && !asleep && !quiet) { asleep = true; S().mood('nap'); }
    if (!asleep && !quiet && !show && (wait -= dt) <= 0 && !S().is('sad') && S().rig()) { S().rig().wave(); wait = rnd(16, 28); }
  }
  /* The dances. Each is a list of [when, up, tilt, width, height, facing]: up is in his own heights, tilt in degrees. */
  const D = {
    jump: [900, [0, 0, 0, 1, 1, 1], [.13, 0, 0, 1.14, .84, 1], [.36, .62, -6, .94, 1.1, 1], [.55, 0, 0, 1.16, .82, 1], [.75, .3, 5, .97, 1.05, 1], [.92, 0, 0, 1.08, .92, 1], [1, 0, 0, 1, 1, 1]],
    twist: [1000, [0, 0, 0, 1, 1, 1], [.14, .06, -17, 1, 1.03, 1], [.32, .06, 17, 1, 1.03, 1], [.5, .06, -17, 1, 1.03, 1], [.68, .06, 17, 1, 1.03, 1], [.85, .03, -8, 1, 1, 1], [1, 0, 0, 1, 1, 1]],
    spin: [1000, [0, 0, 0, 1, 1, 1], [.12, 0, 0, 1.12, .86, 1], [.3, .45, 0, 1, 1.05, .05], [.42, .55, 0, 1, 1.05, -1], [.56, .4, 0, 1, 1.03, .05], [.72, 0, 0, 1.14, .84, 1], [1, 0, 0, 1, 1, 1]],
    shimmy: [1100, [0, 0, 0, 1, 1, 1], [.12, 0, -10, 1.08, .9, 1], [.25, .2, 10, .96, 1.06, 1], [.37, 0, 10, 1.08, .9, 1], [.5, .2, -10, .96, 1.06, 1], [.62, 0, -10, 1.08, .9, 1], [.8, .45, 0, .95, 1.1, 1], [.93, 0, 0, 1.12, .87, 1], [1, 0, 0, 1, 1, 1]],
  };
  function dance(big, calm) {
    wake(); awake = 0; wait = rnd(10, 18); const r = S().runner && S().runner(); S().mood('hop'); if (calm || !r || !r.animate) return; if (S().rig()) S().rig().wave();
    const small = r.getBoundingClientRect().height < 70, k = (small ? 1.7 : 1.1) * (big ? 1.15 : 1), name = big ? ['spin', 'shimmy'].filter(x => x !== last)[0] : ['jump', 'twist', 'jump', 'shimmy'].filter(x => x !== last)[Math.floor(Math.random() * 3) % 3] || 'jump', [ms, ...keys] = D[name]; last = name;
    if (show) show.cancel(); r.parentNode.classList.add('dancing'); // in front of the buttons for a moment
    const a = show = r.animate(keys.map(([at, up, tilt, w, h, face], i) => { const s = i && i < keys.length - 1 ? k : 1; return { offset: at, transformOrigin: '50% 100%', transform: `translate(${i && i < keys.length - 1 ? 55 * (k - 1) : 0}%,${-100 * up}%) rotate(${tilt}deg) scale(${w * s * face},${h * s})`, easing: up > .1 ? 'cubic-bezier(.5,0,.8,.5)' : 'cubic-bezier(.2,.6,.4,1)' }; }), { duration: ms * (big ? 1.35 : 1) });
    a.onfinish = a.oncancel = () => { if (show === a) { show = null; r.parentNode.classList.remove('dancing'); } };
  }
  if (root.addEventListener) ['pointerdown', 'keydown'].forEach(e => root.addEventListener(e, wake, { passive: true, capture: true }));
  root.IDLE = { tick, dance, get on() { return { asleep, dancing: show ? last : '' }; }, _set: o => { if (o.awake !== undefined) awake = o.awake; if (o.wait !== undefined) wait = o.wait; } };
})(globalThis);
