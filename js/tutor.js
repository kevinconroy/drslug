/* The tutor: an arrow that carries a number from where you find it to where you use it, and a "You" tag that sits on the periodic table.
   It draws over the play screen and never blocks a tap. It knows nothing about chemistry: scenes.js and game.js tell it what to point at.
     TUTOR.mount(box)
     TUTOR.point({ key, from, to, chip, delay, once, hand })   from and to are functions that return a page element, or { x, y, w, h } inside the box
     TUTOR.you(fn, text, good)                           the tag. fn returns the box it sits on, or null to hide it
                                                         The arrow plays twice, rests so you can read, then plays again.
     TUTOR.clear()                                       put everything away
     TUTOR.tick(dt, still)                               every frame. still: no movement */
(function (root) {
  const NS = 'http://www.w3.org/2000/svg', LAP = 2.7, CSS = `.tutor{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;overflow:visible}
.tutor .halo{fill:none;stroke:#14191d;stroke-opacity:.55;stroke-width:9;stroke-linecap:round}.tutor .way{fill:none;stroke:#fdc700;stroke-width:4.5;stroke-linecap:round;stroke-dasharray:3 10}
.tutor .tip{fill:#fdc700;stroke:#14191d;stroke-opacity:.55;stroke-width:2}.tutor .ring{fill:none;stroke:#fdc700;stroke-width:4}.tutor .chip rect{fill:#fdc700;stroke:#0b2136;stroke-width:2.5}.tutor .chip text{font:900 19px Nunito,sans-serif;fill:#0b2136;text-anchor:middle;dominant-baseline:central}
.tutor .hand path{fill:#fff;stroke:#0b2136;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.youTag{position:absolute;left:0;top:0;z-index:6;pointer-events:none;background:#0b2136;color:#fdc700;font:900 13px/1.25 Nunito,sans-serif;padding:3px 8px;border-radius:8px;white-space:nowrap;transition:transform .45s cubic-bezier(.3,1.5,.5,1),background .2s}.youTag.good{background:#1e7a45;color:#fff}.youTag::before{content:"";position:absolute;left:50%;top:-5px;margin-left:-6px;border:6px solid transparent;border-top:0;border-bottom-color:currentColor;color:#0b2136}.youTag.good::before{color:#1e7a45}
@media(min-width:1000px){.youTag{font-size:15px}.tutor .chip text{font-size:22px}}`;
  let box, svg, el = {}, tag, spec = null, spot = null;
  const make = (n, c, p) => { const e = root.document.createElementNS(NS, n); if (c) e.setAttribute('class', c); (p || svg).append(e); return e; }, set = (e, o) => Object.entries(o).forEach(([k, v]) => e.setAttribute(k, v));
  function mount(b) {
    box = b; const s = root.document.createElement('style'); s.textContent = CSS; root.document.head.append(s);
    svg = root.document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tutor'); svg.setAttribute('aria-hidden', 'true'); svg.style.display = 'none'; box.append(svg);
    el = { a: make('rect', 'ring'), b: make('rect', 'ring'), halo: make('path', 'halo'), way: make('path', 'way'), tip: make('path', 'tip'), chip: make('g', 'chip'), hand: make('g', 'hand') }; el.hand.innerHTML = '<path d="M8 13V4.5a1.5 1.5 0 0 1 3 0V12M11 11.500v-2a1.500 1.500 0 1 1 3 0V12M14 10.500a1.500 1.500 0 0 1 3 0V12M17 11.500a1.500 1.500 0 0 1 3 0V16a6 6 0 0 1-6 6h-2c-2.114-.292-3.265-1.090-4.500-3L4.200 13.900a1.500 1.500 0 0 1 2.600-1.500L8 14.500"/>'; el.r = make('rect', '', el.chip); el.t = make('text', '', el.chip);
    tag = root.document.createElement('div'); tag.className = 'youTag'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true'); box.append(tag);
  }
  const at = f => { let v = f && f(); if (!v) return null; if (!v.getBoundingClientRect) return v; const r = v.getBoundingClientRect(), o = box.getBoundingClientRect(); return r.width ? { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height } : null; };
  const edge = (r, x, y, pad) => { const cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = x - cx, dy = y - cy, k = Math.min((r.w / 2 + pad) / Math.max(1e-6, Math.abs(dx)), (r.h / 2 + pad) / Math.max(1e-6, Math.abs(dy))); return k >= 1 ? [cx, cy] : [cx + dx * k, cy + dy * k]; };
  function point(s) { spec = spec && spec.key === s.key ? { ...spec, ...s, t: spec.t } : { ...s, t: -(s.delay || 0) }; }
  function you(f, text, good) { spot = f; if (f) { tag.textContent = text; tag.classList.toggle('good', !!good); } else tag.hidden = true; }
  function clear() { spec = null; spot = null; if (svg) svg.style.display = 'none'; if (tag) tag.hidden = true; }
  function tick(dt, still) {
    if (!box) return; const p = at(spot); if (p) { const first = tag.hidden; tag.hidden = false; const w = tag.offsetWidth, x = Math.max(4, Math.min(box.clientWidth - w - 4, p.x + p.w / 2 - w / 2)); if (first) tag.style.transition = 'none'; tag.style.transform = `translate(${x}px,${p.y + p.h - 7}px)`; if (first) { void tag.offsetWidth; tag.style.transition = still ? 'none' : ''; } } else tag.hidden = true;
    if (!spec) { svg.style.display = 'none'; return; } spec.t += dt; const a = at(spec.from), b = at(spec.to); if (!a || !b || spec.t < 0) { svg.style.display = 'none'; return; } svg.style.display = '';
    const acx = a.x + a.w / 2, acy = a.y + a.h / 2, bcx = b.x + b.w / 2, bcy = b.y + b.h / 2, D = Math.hypot(bcx - acx, bcy - acy) || 1, side = bcx >= acx ? -1 : 1, mx = (acx + bcx) / 2 - (bcy - acy) / D * D * .16 * side, my = (acy + bcy) / 2 + (bcx - acx) / D * D * .16 * side, [x0, y0] = edge(a, mx, my, 9), [x1, y1] = edge(b, mx, my, 17), d = `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`, ang = Math.atan2(y1 - my, x1 - mx);
    set(el.halo, { d }); set(el.way, { d }); el.way.style.strokeDashoffset = still ? 0 : -spec.t * 26; const q = (r, t) => `${x1 + r * Math.cos(ang + t)} ${y1 + r * Math.sin(ang + t)}`; set(el.tip, { d: `M${q(9, 0)}L${q(11, 2.35)}L${q(11, -2.35)}Z` });
    const beat = still ? 0 : Math.sin(spec.t * 5) * 1.6; [[el.a, a], [el.b, b]].forEach(([e, r]) => set(e, { x: r.x - 4 - beat, y: r.y - 4 - beat, width: r.w + 8 + 2 * beat, height: r.h + 8 + 2 * beat, rx: 10 }));
    const k = still ? .5 : Math.min(1, (spec.t % LAP) / LAP), m = still ? .5 : Math.max(0, Math.min(1, (k - .1) / .6)), e = m * m * (3 - 2 * m), u = 1 - e, x = u * u * x0 + 2 * u * e * mx + e * e * x1, y = u * u * y0 + 2 * u * e * my + e * e * y1, lap = Math.floor(spec.t / LAP) % 5, quiet = !still && !spec.once && !spec.hand && lap > 1, fade = quiet ? 0 : still ? 1 : k < .08 ? k / .08 : k > .9 ? (1 - k) / .1 : 1, grow = k > .7 && !still ? 1 + .35 * Math.sin(Math.min(1, (k - .7) / .15) * Math.PI) : 1, s = String(spec.chip === undefined ? '' : spec.chip), W = Math.max(32, 15 + s.length * 13);
    el.chip.style.display = s ? '' : 'none'; if (el.t.textContent !== s) el.t.textContent = s; set(el.r, { x: -W / 2, y: -17, width: W, height: 34, rx: 9 }); set(el.chip, { transform: `translate(${x} ${y}) scale(${grow})`, opacity: fade }); el.hand.style.display = spec.hand ? '' : 'none'; if (spec.hand) set(el.hand, { transform: `translate(${x - 14} ${y + 6}) scale(${k < .1 || k > .72 ? 2.3 : 2})`, opacity: fade });
    [el.halo, el.way, el.tip].forEach(e => { e.style.transition = 'opacity .4s'; e.style.opacity = quiet ? 0 : 1; });
    if (spec.once && spec.t > (still ? 1 : LAP * .8)) { const f = spec.once; spec = null; svg.style.display = 'none'; f(); }
  }
  root.TUTOR = { mount, point, you, clear, tick, get on() { return !!spec; }, get key() { return spec && spec.key; } };
})(globalThis);
