// Player's idea: the cuts of a film are flags in the score, and the magnet bends the tempo until a barline lands on the next flag.
(() => {
  const canvas = document.getElementById("cue"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 118;
  const button = document.getElementById("magnet"), tempos = document.getElementById("cue-tags");
  const LONG = 9.6, CUTS = [3.1, 5.6, 9], EVEN = [0, 2.4, 4.8, 7.2, 9.6], FIT = [[0, 3.1, 5.5, 7.9, 10.3], [0, 3.1, 5.6, 8, 10.4], [0, 3.1, 5.6, 9, 11.4]];
  let bars = [...EVEN], goal = EVEN, caught = 0, clock = 0;

  const labels = EVEN.slice(1).map(() => tempos.appendChild(document.createElement("span")));
  button.addEventListener("click", () => {
    caught = caught < CUTS.length ? caught + 1 : 0;
    goal = caught ? FIT[caught - 1] : EVEN;
    button.textContent = caught < CUTS.length ? "Magnet" : "Let go";
    // The film starts over, with a chord on each barline and a tick on each beat
    clock = 0;
    SOUND.phrase(goal.slice(0, -1).flatMap((from, i) => [
      ...[[50, 62, 66, 69], [47, 62, 66, 71], [43, 62, 67, 71], [45, 61, 64, 69]][i].map((midi) => [from, 1, "piano", midi]),
      ...[1, 2, 3].map((beat) => [from + (goal[i + 1] - from) * beat / 4, 0, "hat"]),
    ]).filter(([when]) => when < LONG), { wet: 0.3 });
  });

  // The three shots: a boat at sunset, a walk in the rain, fireworks
  const shots = [
    (x, y, w, h, t) => { box(x, y, w, h, "#f2a57b"); box(x + w * 0.6, y + h * 0.3, 10, 10, "#ffe08a"); box(x, y + h * 0.62, w, h * 0.38, "#3f6f9a"); const b = x + 8 + (t * 6) % (w - 30); box(b, y + h * 0.56, 18, 4, "#5e3a26"); box(b + 8, y + h * 0.56 - 12, 1, 12, "#5e3a26"); box(b + 9, y + h * 0.56 - 11, 7, 8, "#fffaf0"); },
    (x, y, w, h, t) => { box(x, y, w, h, "#5a6d8c"); box(x, y + h - 7, w, 7, "#3c4a63"); for (let k = 0; k < 16; k++) box(x + (k * 23 + t * 14) % w, y + (k * 17 + t * 70) % (h - 8), 1, 4, "#9db4d6"); const p = x + 12 + (t * 9) % (w - 24); drawNimp(ctx, p, y + h - 4, "rust", t, { walk: t * 10, face: 1 }); box(p - 9, y + h - 29, 18, 3, "#e2574c"); box(p - 6, y + h - 32, 12, 3, "#e2574c"); },
    (x, y, w, h, t) => { box(x, y, w, h, "#1d2447"); [[0.3, 0.35, "#f0c24a"], [0.62, 0.28, "#e07ba0"], [0.48, 0.5, "#7cc4e8"]].forEach(([u, v, c], i) => { const r = ((t * 0.7 + i / 3) % 1) * 16; for (let k = 0; k < 8; k++) box(x + w * u + Math.cos(k * 0.785) * r, y + h * v + Math.sin(k * 0.785) * r, 2, 2, c); }); box(x, y + h - 8, w, 8, "#11162e"); },
  ];

  fitCanvas(canvas, H);
  whileVisible(canvas, (dt, t) => {
    clock = PIXEL_STILL ? 2.4 : (clock + dt) % LONG;
    bars = bars.map((b, i) => b + (goal[i] - b) * Math.min(1, PIXEL_STILL ? 1 : dt * 7));
    const W = canvas.width, left = 8, wide = W - 16, at = (s) => left + Math.min(s, LONG) / LONG * wide, shot = CUTS.filter((c) => c < clock && c < 9).length;
    box(0, 0, W, H, "#2b2140");
    // The film, with a streamer before each cut and a punch on it
    const fw = Math.min(W - 16, 116), fx = Math.round((W - fw) / 2), fy = 6, fh = 54, next = CUTS.find((c) => c > clock), last = [...CUTS].reverse().find((c) => c <= clock);
    box(fx - 2, fy - 2, fw + 4, fh + 4, "#11091f");
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
    shots[shot](fx, fy, fw, fh, t);
    if (next && next - clock < 1.6) box(fx + fw * (1 - (next - clock) / 1.6), fy, 3, fh, "#f0c24a");
    if (last && clock - last < 0.25) box(fx + fw / 2 - 7, fy + fh / 2 - 7, 14, 14, "#fffaf0");
    ctx.restore();
    // The strip of shots with its flags
    [0, 3.1, 5.6].forEach((from, i) => box(at(from), 68, at([3.1, 5.6, 9.6][i]) - at(from) - 1, 9, ["#f2a57b", "#5a6d8c", "#3d4a86"][i]));
    CUTS.forEach((c, i) => { box(at(c), 64, 1, 45, i < caught ? "#5fc48c" : "#e2574c"); box(at(c) + 1, 64, 6, 4, i < caught ? "#5fc48c" : "#e2574c"); });
    // The bars
    box(left, 90, wide, 16, "#fffaf0"); for (let k = 0; k < 5; k++) box(left, 92 + k * 3, wide, 1, "#cfc6de");
    bars.forEach((b, i) => { if (b <= LONG) box(at(b) - (i ? 1 : 0), 90, 2, 16, "#231a35"); });
    box(at(clock), 62, 1, 47, "#f0a929");
    labels.forEach((label, i) => {
      const from = bars[i], to = bars[i + 1], text = `${Math.round(240 / (goal[i + 1] - goal[i]))}`;
      if (label.textContent !== text) label.textContent = text;
      label.style.left = `${(at(from) + at(to)) / 2 / W * 100}%`;
      label.style.top = `${83.5 / H * 100}%`;
      label.hidden = (at(to) - at(from)) < 12;
    });
  });
})();
