/* Names that never change. A save and a link both hold ids: which level, which idea, which question. If an id went away or came to mean something else,
   someone's progress or an old link would break. So:
     - An id is never reused for something different.
     - Quick questions are numbered by their place in the list (q:4.2/1, ask:light/frequency/0), so new ones go at the end of a list, never in the middle.
     - Renaming, merging or taking something out? Say so in MOVED: the old id, then the new one, or '' if nothing replaces it. Saves and links follow it.
   tests/ids.test.js holds every id ever released (tests/ids.json) and stops an update that breaks one of these rules. */
(function (root) {
  const MOVED = {
    level: {},    // 'multi': 'double'
    idea: {},     // 'atom/isotopes': 'atom/counting-neutrons'
    section: {},  // '4.4': '4.5'
    question: {}, // 'tug:Cl2': 'tug:F2', or 'H2S': '' to drop it
    deck: {},     // the decks in Match up
    part: {},     // the names of the groups on the first page
    mol: {}       // the molecules you collect in chain mode
  };
  /* What an old id is called today. '' means it's gone. */
  function now(kind, id) { const M = MOVED[kind]; for (let i = 0; i < 9 && Object.prototype.hasOwnProperty.call(M, id); i++) id = M[id]; return id; }
  root.IDS = { MOVED, now };
})(globalThis);
