/* Why a bond angle settles where it does. Every region of electrons around an atom (a bond or a lone pair) pushes on every other one.
   Each region is a point on a ball, and two points push apart with a force of 1/distance².
   make(q) takes one angle question from CHEM.angles. at(t) gives, for the angle t in degrees:
     out   how hard the two bonds push each other apart
     in    how hard everything else pushes them together
     oth   where the other bonds have moved to     lob   where the lone pairs have moved to
   The two pushes are equal at the measured angle, and nowhere else: `k` sets how hard the others push so that this comes out right.
   That is where "a lone pair pushes harder" lives: k is bigger when the measured angle is smaller.
   The frame: both bonds are in the x-y plane and open downward. y is up, and z comes toward you. */
(function (root) {
  const V = root.CHEM.V, R = Math.PI / 180, LP = 1.25; // how much harder a lone pair pushes on the others
  const push = (p, x, w) => { const d = V.sub(p, x), l = V.len(d) || 1e-3; return V.mul(d, w / (l * l * l)); }; // on p, from x
  const flat = (v, n) => V.sub(v, V.mul(n, V.dot(v, n))); // the part along the ball
  function make(q) {
    const u = V.unit(q.D.b[q.ai]), v = V.unit(q.D.b[q.bi]); let s = V.add(u, v); const line = V.len(s) < .06;
    if (line) s = q.D.l[0] ? V.mul(q.D.l[0], -1) : Math.abs(u[1]) < .9 ? [0, 1, 0] : [0, 0, 1];
    const e2 = V.unit(V.sub(u, v)), e1 = V.unit(V.sub(s, V.mul(e2, V.dot(s, e2)))), e3 = V.cross(e2, V.mul(e1, -1)), to = w => { w = V.unit(w); return [V.dot(w, e2), -V.dot(w, e1), V.dot(w, e3)]; };
    const nb = q.D.b.map((w, i) => i).filter(i => i !== q.ai && i !== q.bi), home = [...nb.map(i => to(q.D.b[i])), ...q.D.l.map(to)], w = home.map((_, i) => i < nb.length ? 1 : LP);
    const two = t => { const h = t * R / 2; return [[Math.sin(h), -Math.cos(h), 0], [-Math.sin(h), -Math.cos(h), 0]]; };
    const on = (X, j, ab) => { let f = V.add(push(X[j], ab[0], 1), push(X[j], ab[1], 1)); X.forEach((x, i) => { if (i !== j) f = V.add(f, push(X[j], x, w[i])); }); return f; };
    const AB0 = two(q.real), rest = home.map((h, j) => flat(on(home, j, AB0), h)); // what's left over at the measured shape is taken off, so the model rests exactly there
    let X = home.map(h => h.slice());
    const settle = ab => { X = home.map(h => h.slice()); for (let n = 0; n < 50; n++) X = X.map((x, j) => { const f = V.add(V.sub(flat(on(X, j, ab), x), rest[j]), V.mul(V.sub(home[j], x), .25)), l = V.len(f); return V.unit(V.add(x, V.mul(f, Math.min(.16, .08 / (l || 1))))); }); return X; };
    const both = (ab, t) => { const h = t * R / 2, c = [[-Math.cos(h), -Math.sin(h), 0], [Math.cos(h), -Math.sin(h), 0]]; let f = 0; ab.forEach((p, i) => X.forEach((x, j) => { f += V.dot(push(p, x, w[j]), c[i]) / 2; })); return f; };
    const apart = t => { const h = t * R / 2; return Math.cos(h) / (4 * Math.sin(h) ** 2); };
    X = home.map(h => h.slice()); const c0 = both(AB0, q.real), k = c0 > .01 ? apart(q.real) / c0 : 1; let last = null;
    function at(t) {
      if (last && last.t === t) return last; const ab = two(t); settle(ab); let i = k * both(ab, t), o = Math.max(0, apart(t)); if (!X.length || line && i < .004) { o += Math.max(0, -i); i = 0; } else if (i < 0) { o -= i; i = 0; }
      return last = { t, out: o, in: i, ab, oth: X.slice(0, nb.length), lob: X.slice(nb.length) };
    }
    return { at, k, nb, line, lone: q.D.l.length, more: nb.length };
  }

  /* The model on the screen: it turns in 3D, or faces you so that what you see is the real angle. The angle step and the VSEPR tutorial both use it.
     lay() places everything. near, grab and drag are for a finger: on a ringed atom it changes the angle, and anywhere else it turns the model. */
  const LOW = 60, TILT = [-.14, .62], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, k) => a + (b - a) * Math.min(1, k);
  function model(q, o = {}) {
    const P = make(q), m = { P, q, t: o.t || q.real, mir: o.mir || 1, flat: false, rx: TILT[0], ry: TILT[1], vx: TILT[0], vy: TILT[1], sw: 0, v: 0, X: o.X || null, held: '', F: null, to: null };
    const want = () => { const F = m.F = P.at(Math.round(m.t * 10) / 10); return [...F.ab, ...F.oth, ...F.lob]; };
    m.face = f => { m.flat = f; if (f) { m.vx = 0; m.vy = Math.round(m.ry / Math.PI) * Math.PI; } else { m.vx = TILT[0]; m.vy = Math.round(m.ry / (2 * Math.PI)) * 2 * Math.PI + TILT[1]; } };
    m.set = t => { m.t = clamp(t, LOW, 180); };
    m.lay = (dt, z, T, still) => { // z: the middle of the picture and how long a bond is, { x, y, R }
      if (m.held !== 'turn') { m.rx = still ? m.vx : ease(m.rx, m.vx, dt * 7); m.ry = still ? m.vy : ease(m.ry, m.vy, dt * 7); }
      const W = want(); m.X = !m.X || still ? W : W.map((w, i) => i < 2 || !m.X[i] ? w : V.unit(w.map((v, k) => ease(m.X[i][k], v, dt * 9))));
      m.sw = ease(m.sw, m.flat || m.held || still ? 0 : Math.sin(T * .8) * .07, dt * 4); const ry = m.ry + m.sw, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(m.rx), sx = Math.sin(m.rx), face = Math.max(0, 1 - (m.rx * m.rx + sy * sy) * 9); m.z = z;
      m.to = v => { const a = v[0] * m.mir, x = a * cy + v[2] * sy, z1 = -a * sy + v[2] * cy, Y = v[1] * cx - z1 * sx, Z = v[1] * sx + z1 * cx, k = 1 + Z * .07; return { x: z.x + z.R * (x * k + .3 * Z * face), y: z.y - z.R * (Y * k + .1 * Z * face), z: Z }; }; // facing you, the ones in front and behind step aside a little so that none is hidden
      m.at = m.X.map(m.to); return m;
    };
    const half = p => Math.abs(Math.atan2(p.x - m.z.x, p.y - m.z.y)) / R; let g0 = null;
    m.near = p => { const d = [0, 1].map(i => Math.hypot(m.at[i].x - p.x, m.at[i].y - p.y)), i = d[0] < d[1] ? 0 : 1; return d[i] < Math.max(34, m.z.R * .34) ? i : -1; };
    m.grab = p => { const i = m.near(p); m.v = 0; g0 = { h: m.t / 2, p0: half(p), x: p.x, y: p.y }; if (i < 0) { m.held = 'turn'; m.ry += m.sw; m.sw = 0; m.vx = m.rx; m.vy = m.ry; } else { m.held = 'swing'; if (!m.flat) m.face(true); } return i; };
    m.drag = p => { if (m.held === 'swing') return m.set(Math.round((g0.h + half(p) - g0.p0) * 4) / 2); m.ry += (p.x - g0.x) * .011; m.rx = clamp(m.rx + (p.y - g0.y) * .011, -1.45, 1.45); g0.x = p.x; g0.y = p.y; m.vx = m.rx; m.vy = m.ry; m.flat = false; };
    m.drop = () => { const was = m.held; m.held = ''; if (was === 'turn' && Math.abs(m.ry - Math.round(m.ry / Math.PI) * Math.PI) < .2 && Math.abs(m.rx) < .2) m.face(true); return was; }; // almost facing you, so finish the turn
    m.free = dt => { // nobody is holding it, so the pushes move it
      for (let n = 0; n < 4; n++) { const F = P.at(Math.round(m.t * 20) / 20), h = dt / 4; m.v += ((F.out - F.in) * 5200 - m.v * 5) * h; m.t += m.v * h; if (m.t > 180) { m.t = 180; m.v *= -.35; } if (m.t < LOW) { m.t = LOW; m.v = 0; } }
      if (Math.abs(m.t - q.real) < .15 && Math.abs(m.v) < 3) { m.t = q.real; m.v = 0; } return m.v !== 0 || m.t !== q.real;
    };
    return m;
  }
  root.PUSH = { make, model, LOW };
  if (typeof module !== 'undefined') module.exports = root.PUSH;
})(globalThis);
