// The floors of the music building. Each scene draws itself: s.n counts the presses, s.at is the time of the last one, F is the floor line.
// sound gives the phrase that a press plays, as [when, how long, sound, midi].
const FLOORS = {
  // Three choristers warm up a step higher at each press
  rehearse: { wall: "#d9a7b0", at: (W) => SHAFT + 18, sound: (n) => [0, 2, 4, 2, 0].flatMap((up, i) => [["soprano", 62], ["alto", 62], ["tenor", 50], ["bass", 50]].map(([kind, low]) => [i / 2, 0.45, kind, low + up + n % 4])), draw({ box, ctx, W, F, t, s }) {
    const gap = Math.min(26, (W - SHAFT - 58) / 3), go = t - s.at;
    box(SHAFT + 36, 10, W - SHAFT - 50, 20, "#fffaf0"); for (let k = 0; k < 5; k++) box(SHAFT + 38, 13 + k * 3, W - SHAFT - 54, 1, "#a49dba");
    for (let k = 0; k < 5; k++) { const on = go < 2.5 && Math.floor(go * 2) >= k, up = [0, 1, 2, 1, 0][k] + s.n % 4; box(SHAFT + 44 + k * (W - SHAFT - 74) / 4, 24 - up * 1.5, 4, 3, on ? "#e2574c" : "#231a35"); }
    box(SHAFT + 34, F - 6, W - SHAFT - 46, 6, "#a86b42");
    ["plum", "rust", "slate"].forEach((look, i) => { const x = SHAFT + 50 + i * gap; drawNimp(ctx, x, F - 5, look, t); if (go < 2.5) box(x - 1, F - 16, 3, 2, "#8a2f3c"); });
  } },
  // A parish choir loft: candles, and the window glows with the verse
  chapel: { wall: "#c7bfe0", at: (W) => SHAFT + (W - SHAFT) * 0.5 - 14, sound: (n) => [0, 1, 6, 7].flatMap((c, i) => CHORALE[c].map((midi, v) => [i * 0.75, i < 3 ? 0.7 : 1.2, ["soprano", "alto", "tenor", "bass"][v], midi])), draw({ box, ctx, W, F, t, s }) {
    const mid = SHAFT + (W - SHAFT) * 0.5, lit = Math.max(0, 1 - (t - s.at) / 3), glass = ["#e2574c", "#f0a929", "#4c9f70", "#3b7dd8", "#9a5bb0"];
    box(mid - 22, 6, 44, 34, "#6b5f8a"); box(mid - 18, 2, 36, 4, "#6b5f8a");
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { ctx.globalAlpha = 0.45 + 0.55 * Math.max(lit, 0.15 + 0.1 * Math.sin(t + x + y)); box(mid - 20 + x * 7, 8 + y * 6, 5, 5, glass[(x * 2 + y + s.n) % 5]); } ctx.globalAlpha = 1;
    [SHAFT + 12, W - 18].forEach((x) => { box(x, F - 20, 4, 20, "#fffaf0"); box(x + 1, F - 24 - Math.round(Math.sin(t * 9 + x)), 2, 4, "#f0a929"); });
    const seats = [mid - 36, mid + 8, mid + 30]; ["mint", "rust", "plum"].forEach((look, i) => drawNimp(ctx, seats[i], F, look, t));
    if (lit > 0.1) seats.forEach((x) => box(x - 1, F - 11, 3, 2, "#8a2f3c"));
  } },
  // A film on the wall, and its sound as a wave under it
  film: { wall: "#4a4468", at: (W) => SHAFT + 18, sound: (n) => [
    [[0, 2, "cello", 50], [0, 2, "horn", 57], [0.2, 1.8, "violin", 66], [0.8, 1.2, "flute", 81]],
    [83, 78, 86, 81, 90, 85].map((midi, i) => [i * 0.33, 0.3, "piano", midi]),
    [55, 62, 59, 62, 55, 62, 67].map((midi, i) => [i * 0.28, 0.2, i % 2 ? "piano" : "guitar", midi]),
  ][n % 3], draw({ box, W, F, t, s }) {
    const left = SHAFT + 34, wide = W - left - 14, go = t - s.at, scene = s.n % 3;
    box(left, 6, wide, 32, "#11091f"); box(left + 2, 8, wide - 4, 28, ["#f2a57b", "#1d2447", "#7fb58a"][scene]);
    if (scene === 0) { box(left + wide * 0.6, 14, 9, 9, "#ffe08a"); box(left + 2, 26, wide - 4, 10, "#3f6f9a"); }
    if (scene === 1) for (let k = 0; k < 9; k++) box(left + 6 + (k * 19) % (wide - 12), 10 + (k * 7) % 22, 1, 1, "#fff6d8");
    if (scene === 2) { box(left + 2, 28, wide - 4, 8, "#4f9457"); const x = left + 8 + (t * 12) % (wide - 20); box(x, 22, 9, 6, "#c05c3c"); box(x + 7, 18, 5, 5, "#c05c3c"); }
    for (let k = 0; k < wide / 4; k++) { const high = 1 + Math.abs(Math.sin(k * 1.7 + s.n) * Math.sin(k * 0.45)) * (go < 2 ? 13 : 5); box(left + k * 4, 47 - high / 2, 2, high, k / (wide / 4) < go / 2 ? "#f0a929" : "#8b83a3"); }
    drawTable(box, W - 48, F, 34); [0, 1, 2, 3].forEach((k) => box(W - 44 + k * 7, F - 17 - (k * 3 + s.n) % 4, 3, 4 + (k * 3 + s.n) % 4, "#d9d4e6"));
  } },
  // The single: a record turns and the bars move
  single: { wall: "#8fc7d8", at: (W) => W - 20, sound: (n) => [[57, 60, 64], [53, 60, 65], [55, 60, 64], [55, 59, 62]].flatMap((chord, i) => [
    ...[0, 0.75].flatMap((late) => chord.map((midi) => [i + late, 0.6, "piano", midi])), [i, 0.9, "cello", [45, 41, 48, 43][i]],
    [i, 0, "kick"], [i + 0.5, 0, "snare"], ...[0, 0.25, 0.5, 0.75].map((late) => [i + late, 0, "hat"]),
  ]), draw({ box, ctx, W, F, t, s }) {
    const x = SHAFT + 34, y = 34, spin = t * (t - s.at < 4 ? 6 : 1.5), go = t - s.at;
    box(x - 24, y - 24, 48, 48, "#e07ba0"); ctx.fillStyle = "#231a35"; ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.fill();
    box(x - 6, y - 6, 12, 12, "#f0a929"); box(x - 1, y - 1, 2, 2, "#231a35"); box(x + Math.cos(spin) * 15 - 1, y + Math.sin(spin) * 15 - 1, 3, 3, "#6b5f8a"); box(x - Math.cos(spin) * 11 - 1, y - Math.sin(spin) * 11 - 1, 2, 2, "#6b5f8a");
    for (let k = 0; k < Math.floor((W - x - 74) / 6); k++) { const high = 4 + Math.abs(Math.sin(t * (go < 4 ? 7 : 2) + k * 1.3)) * (go < 4 ? 26 : 9); box(x + 34 + k * 6, y + 22 - high, 4, high, "#3f8f9f"); }
  } },
  // A wedding band: drums, a guitar and lights
  band: { wall: "#a99fd0", at: (W) => W * 0.5, sound: (n) => [40, 40, 45, 45, 47, 40].flatMap((low, i) => [
    ...[0, 0.25].flatMap((late) => [0, 7, 12].map((up) => [i / 2 + late, 0.22, "guitar", low + up + n % 3])),
    [i / 2, 0, i % 2 ? "snare" : "kick"], [i / 2, 0, "hat"], [i / 2 + 0.25, 0, "hat"],
  ]), draw({ box, ctx, W, F, t, s }) {
    const go = t - s.at, loud = go < 3, hit = loud && t * 4 % 1 < 0.4, drum = W - 40;
    [0.3, 0.55, 0.8].forEach((u, i) => { ctx.globalAlpha = loud ? 0.35 : 0.12; ctx.fillStyle = ["#f0a929", "#e07ba0", "#7cc4e8"][(i + s.n) % 3]; ctx.beginPath(); ctx.moveTo(W * u, 0); ctx.lineTo(W * u - 18, F); ctx.lineTo(W * u + 18, F); ctx.fill(); ctx.globalAlpha = 1; });
    box(SHAFT, F - 5, W, 5, "#6b5f8a");
    drawNimp(ctx, drum, F - 10, "slate", t, { mood: loud ? "type" : "" }); box(drum - 9, F - 17, 18, 13, "#e2574c"); box(drum - 7, F - 15, 14, 9, "#fffaf0"); box(drum - 20, F - 14, 9, 7, "#3b7dd8"); box(drum - 21, F - 25 + (hit ? 1 : 0), 11, 1, "#f0a929"); box(drum - 16, F - 24, 1, 10, "#231a35");
    drawNimp(ctx, SHAFT + 30, F - 4, "plum", t); box(SHAFT + 24, F - 14, 11, 7, "#c05c3c"); box(SHAFT + 34, F - 15, 13, 2, "#5e3a26");
    if (loud) for (let k = 0; k < 4; k++) { const up = (go * 0.6 + k / 4) % 1; ctx.globalAlpha = 1 - up; const x = SHAFT + 44 + k * 24; box(x, F - 26 - up * 18, 3, 3, "#fffaf0"); box(x + 2, F - 33 - up * 18, 1, 8, "#fffaf0"); ctx.globalAlpha = 1; }
  } },
  // Three judges hold up their scores
  judge: { wall: "#8fc1a9", at: (W) => SHAFT + 16, sound: (n) => [0, 1, 2].map((i) => [i * 0.35, 0.6, "piano", [72, 76, 79][(n + i) % 3]]), draw({ box, ctx, W, F, t, s }) {
    const go = t - s.at, gap = Math.min(34, (W - SHAFT - 50) / 3), left = SHAFT + 50;
    box(left - 14, 10, W - left, 14, "#fffaf0"); for (let k = 0; k < 7; k++) box(left - 10 + k * (W - left - 14) / 7, 14, 5, 6, ["#e2574c", "#f0a929", "#4c9f70", "#3b7dd8"][k % 4]);
    ["mint", "plum", "slate"].forEach((look, i) => {
      const x = left + 4 + i * gap, up = Math.max(0, Math.min(1, (go - i * 0.35) * 3)) * (go < 3.2 ? 1 : 0);
      drawNimp(ctx, x, F - 5, look, t);
      if (up) { const y = F - 24 - up * 14; box(x + 6, y + 10, 1, 10, "#5e3a26"); box(x, y, 14, 11, "#fffaf0"); const n = 8 + (s.n + i) % 3; for (let k = 0; k < n - 4; k++) box(x + 2 + (k % 3) * 4, y + 2 + Math.floor(k / 3) * 4, 3, 3, "#e2574c"); }
    });
    box(left - 14, F - 14, gap * 3, 4, "#a86b42"); box(left - 14, F - 10, gap * 3, 10, "#8a5434");
  } },
};
