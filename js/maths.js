/* Parentheses in lines of math, so nobody has to remember which operation goes first.
     MATHS.paren('5 + 3 × 7 = 26')          '5 + (3 × 7) = 26'          a product inside a sum
     MATHS.paren('2.1 ÷ 3.5 × 100')         '(2.1 ÷ 3.5) × 100'         ÷ with another × or ÷
     MATHS.paren('0.25 mol × 6.02 × 10²³')  '0.25 mol × (6.02 × 10²³)'  a power of ten inside a calculation
     MATHS.paren('4.0 mol × 3/2')           '4.0 mol × (3/2)'           a ratio
     MATHS.tidy(card)                       the same for everything a card says
   It only adds parentheses. Running it twice changes nothing, and a line that's already clear stays as it is. */
(function (root) {
  const SCI = /[−-]?\d[\d.,]* × 10(?:<sup>[−+-]?\d+<\/sup>|[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, OP = / ([×÷+−]) (?=\S)/g, PUA = 0xE000;
  const UNIT = '(?:(?:half-)?[a-zA-Zµ°Å%]+(?:[²³]|<su[bp]>[^<]*</su[bp]>)*(?:[/·][a-zA-Z°]*(?:[²³]|[\\uE000-\\uF8FF])?)*)';
  const NUM = '(?:[+−-]?√?[\\d½⅓¼⅛⅔¾][\\d.,/½⅓¼⅛⅔¾]*%?(?:[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?|[−√]*[\\uE000-\\uF8FF]+(?:[²³]|<sup>[^<]*</sup>)?)';
  const PROSE = /^(?:a|an|and|as|at|by|each|for|from|go|goes|has|have|in|into|is|it|of|on|or|per|so|that|the|then|they|this|to|which|with|you|more|times|makes?|gives?|needs?|left|take|takes|add|only)$/i;
  const TAIL = new RegExp(`(?:^|[\\s])(${NUM}(?: ${UNIT})?)$`), HEAD = new RegExp(`^(${NUM}(?: ${UNIT})?)`), END = /[=≈;:?!→⇌]|\.(?=\s|$)|,(?=\s)|<br\s*\/?>/, ENDS = new RegExp(END.source, 'g');
  // the last thing in the text before an operator, and the first thing after one
  const last = t => { const seg = t.slice(ends(t)), lead = seg.match(/^\s*/)[0].length, s = seg.slice(lead), m = s.match(TAIL); if (m) { const u = m[1].split(' ')[1]; if (!u || !PROSE.test(u)) return m[1]; } const w = s.split(' '); return w.length < 6 && !w.some(x => PROSE.test(x) && !/^(?:in|of|to|for|the|per|and)$/i.test(x)) ? s : w[w.length - 1]; };
  const ends = t => { let at = 0; for (const m of t.matchAll(ENDS)) at = m.index + m[0].length; return at; };
  const first = t => { const e = t.search(END), s = (e < 0 ? t : t.slice(0, e)).replace(/\s+$/, ''), h = s.match(HEAD); if (h) { const u = h[1].split(' ')[1]; return u && PROSE.test(u) ? h[1].split(' ')[0] : h[1]; } const w = s.split(' '), stop = w.findIndex(x => PROSE.test(x) && !/^(?:of|the|per)$/i.test(x)), p = stop > 0 ? w.slice(0, stop) : w; return p.length < 6 ? p.join(' ') : p[0]; };

  function flat(s, keep) { // one level, with nothing in parentheses left in it
    const hold = x => { keep.push(x); return String.fromCharCode(PUA + keep.length - 1); }, sci = new Set(); s = s.replace(SCI, x => { const c = hold(x); sci.add(c); return c; });
    const ops = [...s.matchAll(OP)].map(m => ({ at: m.index, op: m[1] })); if (!ops.length) return s;
    // chains of operands: a operator is in the same chain as the one before it when what's between them is one operand
    const chains = []; let ch = null;
    ops.forEach((o, i) => { const after = s.slice(o.at + 3, i + 1 < ops.length ? ops[i + 1].at : undefined), before = s.slice(i ? ops[i - 1].at + 3 : 0, o.at), f = first(after); if (!ch) { const l = last(before); ch = { from: o.at - l.length, x: [l], op: [] }; } ch.op.push(o.op); const whole = i + 1 < ops.length && (f === after || oneThing(after)); ch.x.push(whole ? after : f); if (!whole) { ch.to = o.at + 3 + f.length; chains.push(ch); ch = null; } });
    let out = '', p = 0; const plus = c => c === '+' || c === '−', w = x => `(${x})`;
    chains.forEach(c => { if (c.from < p) return; out += s.slice(p, c.from); p = c.to; const sum = c.op.some(plus), runs = [[c.x[0]]], rop = [[]], join = [];
      c.op.forEach((o, i) => { if (plus(o)) { join.push(o); runs.push([c.x[i + 1]]); rop.push([]); } else { runs[runs.length - 1].push(c.x[i + 1]); rop[rop.length - 1].push(o); } });
      const isSci = x => [...x].some(q => sci.has(q)), one = x => c.op.length && isSci(x) ? w(x) : x, said = runs.map((r, k) => { const o = rop[k]; if (!o.length) return one(r[0]); r = r.map((x, i) => i && o[i - 1] === '×' && /^\d+\/\d+$/.test(x) ? w(x) : one(x));
        let t = r[0], n = 0; o.forEach((q, i) => { if (n && (q === '÷' || o[i - 1] === '÷')) { t = w(t); n = 0; } t += ` ${q} ${r[i + 1]}`; n++; }); return sum ? w(t) : t; });
      out += said.reduce((a, t, k) => k ? `${a} ${join[k - 1]} ${t}` : t, ''); });
    return out + s.slice(p);
  }
  const oneThing = t => !END.test(t) && t.split(' ').length < 5 && !t.split(' ').some(x => PROSE.test(x) && !/^(?:of|the|per)$/i.test(x));
  function paren(text) {
    if (typeof text !== 'string' || !/ [×÷] /.test(text) || text.includes('<svg')) return text; const keep = []; let s = text, m;
    const inner = /[([]([^()[\]]*)[)\]]/; while ((m = s.match(inner))) { const x = m[0][0] + flat(m[1], keep) + m[0][m[0].length - 1]; keep.push(x); s = s.slice(0, m.index) + String.fromCharCode(PUA + keep.length - 1) + s.slice(m.index + m[0].length); if (keep.length > 900) return text; }
    s = flat(s, keep); for (let i = 0; i < 12 && /[\uE000-\uF8FF]/.test(s); i++) s = s.replace(/[\uE000-\uF8FF]/g, c => keep[c.charCodeAt(0) - PUA]); return s;
  }
  const SAYS = ['ask', 'sub', 'right', 'opts', 'why', 'clue', 'model', 'marks', 'fact'], each = v => Array.isArray(v) ? v.map(each) : root.MATHS.paren(v), fix = o => { SAYS.forEach(k => { if (typeof o[k] === 'string' || Array.isArray(o[k])) o[k] = each(o[k]); }); return o; };
  const tidy = c => { fix(c); (c.phases || []).forEach(fix); if (c.notes) c.notes = each(c.notes); return c; };
  /* The number as a line prints it, so the next step can start from what the reader sees: shown('1.34 × 10⁻³ M') is 0.00134 */
  const shown = t => { const m = String(t).replace(/<sup>([−-]?\d+)<\/sup>/g, (_, x) => [...x].map(c => /[−-]/.test(c) ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')).replace(/<[^>]+>/g, '').replace(/,(?=\d{3})/g, '').match(/([−-]?)(\d[\d.]*|\.\d+)(?: × 10([⁻⁺]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/); return m ? (m[1] ? -1 : 1) * +`${m[2]}e${m[4] ? (m[3] === '⁻' ? '-' : '') + [...m[4]].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('') : 0}` : NaN; }, as = (f, v) => shown(f(v));
  root.MATHS = { paren, tidy, each, shown, as };
})(globalThis);
