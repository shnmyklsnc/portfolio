// Variorum's idea: two versions of a score, the other one small and colored above, and each change is kept or taken.
(() => {
  const canvas = document.getElementById("compare"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 92;
  const say = document.getElementById("compare-say"), keep = document.getElementById("keep"), take = document.getElementById("take");
  // A note is [the beat it starts on, its height above the lowest line in half gaps, its length]
  const MINE = [[[0, 2, 1], [1, 4, 1], [2, 5, 2]], [[0, 6, 2], [2, 5, 2]], [[0, 4, 1], [1, 5, 1], [2, 3, 2]], [[0, 2, 4]]];
  const CHANGES = [
    { bar: 1, notes: [[0, 6, 1], [1, 7, 1], [2, 6, 1], [3, 5, 1]], text: "Bar 2: the other version has quicker notes." },
    { bar: 3, notes: [[0, 1, 2], [2, 2, 2]], text: "Bar 4: the other version ends with a turn." },
  ];
  let at = 0, taken = [], since = 0;

  function show() {
    const change = CHANGES[at], n = taken.filter(Boolean).length;
    say.textContent = change ? change.text : n ? `Merged, with ${n} of 2 changes taken. The earlier version is kept too.` : "Nothing taken. Your score stays as it was.";
    keep.textContent = change ? "Keep mine" : "Start over";
    take.hidden = !change;
  }
  // The bar that was picked, on a piano. The lowest line is an E.
  const SCALE = [64, 65, 67, 69, 71, 72, 74, 76];
  const hear = (notes) => SOUND.phrase(notes.map(([beat, step, long]) => [beat * 0.45, long * 0.45, "piano", SCALE[step]]), { wet: 0.3 });
  function choose(yes) {
    if (at >= CHANGES.length) { at = 0; taken = []; } else { hear(yes ? CHANGES[at].notes : MINE[CHANGES[at].bar]); taken[at] = yes; at += 1; since = 0; }
    show();
  }
  keep.addEventListener("click", () => choose(false));
  take.addEventListener("click", () => choose(true));

  function staff(left, wide, low, gap, color) { for (let k = 0; k < 5; k++) box(left, low - k * gap, wide, 1, color); }
  function notes(list, left, wide, low, gap, color) {
    list.forEach(([beat, step, long]) => {
      const x = left + 4 + beat / 4 * (wide - 6), y = low - step * gap / 2, w = gap + 1, open = long > 1;
      if (step < 0) box(x - 2, low + gap, w + 4, 1, color);
      box(x, y - gap / 2 + 0.5, w, gap - 1, color);
      if (open) box(x + 1, y - gap / 2 + 1.5, w - 2, Math.max(1, gap - 3), "#fffaf0");
      if (long < 4) { const up = step < 5; box(up ? x + w - 1 : x, up ? y - gap * 3 : y, 1, gap * 3, color); }
    });
  }

  fitCanvas(canvas, H);
  whileVisible(canvas, (dt) => {
    since += dt;
    const W = canvas.width, left = 14, wide = (W - left - 8) / 4, low = 74, change = CHANGES[at];
    box(0, 0, W, H, "#fffaf0");
    staff(6, W - 14, low, 5, "#a49dba");
    [6, ...[1, 2, 3, 4].map((k) => left + wide * k)].forEach((x) => box(x, low - 20, 1, 21, "#231a35"));
    MINE.forEach((bar, i) => {
      const c = CHANGES.findIndex((e) => e.bar === i), here = change?.bar === i, got = taken[c];
      const x = left + wide * i;
      if (here) box(x + 1, low - 28, wide - 1, 36, "rgba(240,169,41,.22)");
      const fresh = c >= 0 && c === at - 1 && since < 0.9;
      notes(got ? CHANGES[c].notes : bar, x, wide, low, 5, fresh ? (got ? "#d9780a" : "#2f7a52") : "#231a35");
      if (c >= 0 && taken[c] === undefined) { staff(x + 1, wide - 2, 34, 4, "#f0c98a"); notes(CHANGES[c].notes, x, wide, 34, 4, "#d9780a"); }
    });
  });
  show();
})();
