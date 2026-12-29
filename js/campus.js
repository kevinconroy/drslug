/* The view from campus: redwoods, Monterey Bay and a low gold sun, in UC Santa Cruz blue and gold.
     CAMPUS.paint(svg)          the big picture on the opening page, painted into an SVG group (560 by 340)
     CAMPUS.night(svg)          the same bay after dark, behind the results page (800 by 260)
   To change it, edit INK (colors) or the tree lists: [x, ground, height, seed]. */
(function (root) {
  const INK = { sky: '#d3e9f7', haze: '#a9d3ec', bay: '#13a5dc', deep: '#006aad', wood: '#003c6c', dark: '#00294b', sun: '#fdc700', glint: '#ffe27a' };
  function rand(seed) { return () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; } // the same trees every time
  const n1 = v => Math.round(v * 10) / 10;
  // A redwood: tall and narrow, short drooping branches, bare at the foot, with a flared base.
  function tree(x, ground, h, seed) {
    const r = rand(seed * 7919 + 13), top = ground - h, crown = h * .86, wide = h * .105 + 5, steps = Math.max(7, Math.round(h / 13)), foot = Math.max(2.2, h * .017), side = dir => {
      const p = []; for (let i = 0; i < steps; i++) { const a = (i + .75 + r() * .3) / steps, w = wide * Math.pow(a, .62) * (a > .8 ? 1 - (a - .8) * 1.6 : 1) * (.72 + r() * .42), y = top + crown * a; p.push([x + dir * w, y + h * .012], [x + dir * w * .36, y - h * .004]); } return p; };
    const R = side(1), Lf = side(-1).reverse(); return `M${n1(x)} ${n1(top)}` + R.map(q => 'L' + q.map(n1).join(' ')).join('') + `L${n1(x + foot)} ${n1(top + crown)}L${n1(x + foot)} ${n1(ground - h * .03)}L${n1(x + foot * 2.2)} ${n1(ground + 2)}L${n1(x - foot * 2.2)} ${n1(ground + 2)}L${n1(x - foot)} ${n1(ground - h * .03)}L${n1(x - foot)} ${n1(top + crown)}` + Lf.map(q => 'L' + q.map(n1).join(' ')).join('') + 'Z';
  }
  const grove = (list, color) => `<path fill="${color}" d="${list.map(t => tree(...t)).join('')}"/>`;
  const glints = (x, y, list) => `<g stroke="${INK.glint}" stroke-width="3.5" stroke-linecap="round">${list.map(([dx, dy, w]) => `<path d="M${x + dx - w / 2} ${y + dy}h${w}"/>`).join('')}</g>`;
  // a fallen redwood for Dr. Slug to stand on
  const log = (x, y, w) => `<path fill="${INK.dark}" d="M${x} ${y}h${w}c13 0 22 9 22 20s-9 20-22 20h-${w}c-10 0-17-9-17-20s7-20 17-20z"/><path stroke="${INK.wood}" stroke-width="3.5" stroke-linecap="round" fill="none" d="M${x + 34} ${y + 12}h${w * .3}M${x + 58} ${y + 25}h${w * .22}M${x + w * .52} ${y + 17}h${w * .3}M${x + w * .46} ${y + 31}h${w * .38}"/><g fill="none" stroke="${INK.sun}"><ellipse cx="${x}" cy="${y + 20}" rx="14" ry="19" fill="${INK.wood}" stroke-width="3"/><ellipse cx="${x}" cy="${y + 20}" rx="8.500" ry="12" stroke-width="2"/><ellipse cx="${x}" cy="${y + 20}" rx="3" ry="4.500" stroke-width="2"/></g>`;
  function paint(g) {
    g.innerHTML = `<defs><clipPath id="cpA"><rect width="560" height="340" rx="22"/></clipPath></defs><g clip-path="url(#cpA)"><rect width="560" height="340" fill="${INK.sky}"/>
      <circle cx="170" cy="196" r="92" fill="${INK.sun}"/><path fill="${INK.haze}" d="M0 214c60-22 90-14 150-3 90 12 180-24 250-26 70-2 110 14 160 20v40H0z"/>
      <rect y="214" width="560" height="126" fill="${INK.bay}"/><path fill="${INK.deep}" d="M0 250c70-9 120 8 200 3s150-12 220-3 100 4 140-2v92H0z"/>${glints(170, 214, [[0, 9, 118], [-22, 20, 62], [34, 21, 40], [6, 31, 78], [-10, 44, 36], [22, 56, 52], [-4, 69, 24]])}
      ${grove([[14, 330, 250, 3], [60, 336, 176, 8], [548, 330, 286, 5], [494, 334, 214, 11], [452, 336, 150, 2]], INK.deep)}
      ${grove([[-10, 344, 330, 21], [36, 344, 214, 14], [84, 344, 118, 9], [522, 344, 262, 17], [574, 344, 344, 6], [474, 344, 132, 12]], INK.wood)}
      <path fill="${INK.wood}" d="M0 322c60-14 130 2 210-6s210-12 350 2v24H0z"/></g>${log(262, 304, 262)}`;
  }
  function night(g) { // the stars you earn go in this sky
    const r = rand(77), specks = Array.from({ length: 46 }, () => `<circle cx="${n1(r() * 800)}" cy="${n1(r() * 150)}" r="${n1(.7 + r() * 1.1)}"/>`).join('');
    g.innerHTML = `<rect width="800" height="260" fill="${INK.wood}"/><g fill="#fff" opacity=".55">${specks}</g><path fill="#0b4f88" d="M0 176c110-30 190-14 290-8s200-26 300-20 150 20 210 26v40H0z"/><rect y="188" width="800" height="72" fill="${INK.deep}"/><path fill="#00558c" d="M0 214c120-10 240 8 360 2s260-12 440 2v42H0z"/>
      <g stroke="#7cc4ec" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M250 200h70M345 207h44M300 222h90M430 201h60M455 228h50"/></g>
      ${grove([[96, 262, 190, 3], [150, 262, 128, 8], [716, 262, 204, 5], [650, 262, 134, 11]], '#06447a')}${grove([[20, 262, 236, 21], [62, 262, 158, 14], [122, 262, 88, 9], [684, 262, 96, 12], [752, 262, 176, 17], [790, 262, 240, 6]], INK.dark)}<path fill="${INK.dark}" d="M0 248c140-12 260 2 400-4s260-6 400 0v16H0z"/>`;
  }
  root.CAMPUS = { paint, night, INK };
})(globalThis);
