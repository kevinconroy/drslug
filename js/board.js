/* The blackboard behind everything. It's drawn once when the page opens, then stretched to fit the window.
     BOARD.mount(canvas)
   To change it, edit COLOR, SWIPES (eraser marks) or GHOSTS (old chalk that didn't quite wipe off). */
(function (root) {
  const W = 1600, H = 1000, COLOR = '#262e2b', CHALK = '235,240,232';
  // eraser strokes: where it starts, where it ends, how much it bows, how wide
  const SWIPES = [[-60, 150, 760, 90, 60, 120], [420, 260, 1300, 190, -70, 130], [900, 90, 1680, 210, 50, 110], [-80, 420, 620, 520, -60, 140], [500, 560, 1240, 470, 80, 120], [1080, 430, 1700, 560, -50, 150], [40, 760, 820, 690, 60, 130], [760, 800, 1500, 880, -70, 120], [-60, 930, 560, 900, 40, 110], [1180, 720, 1690, 690, 60, 120], [260, 60, 520, 640, 90, 100], [1260, 300, 1420, 940, -80, 110]];
  const GHOSTS = [['E = hν', 1180, 170, 58, -4], ['109.5°', 150, 610, 50, 5], ['2, 8, 8', 700, 900, 46, -3], ['δ+', 1420, 640, 60, 6]];
  function rand(seed) { return () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; } // the same marks every time
  function mount(cv) {
    const g = cv.getContext('2d'), r = rand(2027); if (!g) return; cv.width = W; cv.height = H; g.fillStyle = COLOR; g.fillRect(0, 0, W, H); g.lineCap = 'butt';
    // old chalk, mostly gone
    g.textAlign = 'center'; GHOSTS.forEach(([t, x, y, s, a]) => { g.save(); g.translate(x, y); g.rotate(a / 57.3); g.font = `400 ${s}px "Paytone One",sans-serif`; g.fillStyle = `rgba(${CHALK},.035)`; g.fillText(t, 0, 0); g.restore(); });
    [[320, 330, 62], [1390, 420, 54]].forEach(([x, y, q]) => { g.strokeStyle = `rgba(${CHALK},.035)`; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3 + .52; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.stroke(); g.beginPath(); g.arc(x, y, q * .58, 0, 7); g.stroke(); });
    // each swipe is a bundle of thin streaks, the way felt leaves them
    SWIPES.forEach(([x1, y1, x2, y2, bow, wide]) => { const n = Math.round(wide / 2.2), nx = -(y2 - y1), ny = x2 - x1, len = Math.hypot(nx, ny); for (let i = 0; i < n; i++) { const k = (i / (n - 1) - .5), off = k * wide, a = (.006 + r() * .024) * (1 - Math.abs(k) * 1.1), ox = nx / len * off, oy = ny / len * off, s = r() * 70, e = r() * 70, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      g.strokeStyle = `rgba(${CHALK},${Math.max(0, a)})`; g.lineWidth = 1 + r() * 3.4; g.beginPath(); g.moveTo(x1 + ox + ux * s, y1 + oy + uy * s); g.quadraticCurveTo((x1 + x2) / 2 + ox + nx / len * bow, (y1 + y2) / 2 + oy + ny / len * bow, x2 + ox - ux * e, y2 + oy - uy * e); g.stroke(); } });
    // dust
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${CHALK},${.015 + r() * .05})`; const q = r() < .93 ? 1 : 2; g.fillRect(r() * W, r() * H, q, q); }
  }
  root.BOARD = { mount };
})(globalThis);
