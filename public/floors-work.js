// The floors of the work building. Each scene draws itself: s.n counts the presses, s.at is the time of the last one, F is the floor line.
const FLOORS = {
  // A linked list grows on the board, and a student raises a hand
  teach: { wall: "#8fc1a9", at: (W) => W - 18, draw({ box, ctx, W, F, t, s }) {
    const left = SHAFT + 10, wide = W - left - 34, room = Math.max(2, Math.floor((wide - 6) / 17)), n = 1 + s.n % room;
    box(left, 8, wide, 28, "#7b4f34"); box(left + 2, 10, wide - 4, 24, "#2f5d50");
    for (let i = 0; i < n; i++) {
      const x = left + 6 + i * 17, chalk = i === n - 1 && t - s.at < 0.6 ? "#f0c24a" : "#e9f4ee";
      box(x, 17, 11, 9, chalk); box(x + 1, 18, 9, 7, "#2f5d50"); box(x + 3, 20, 3, 3, chalk);
      if (i < n - 1) box(x + 11, 21, 6, 1, "#e9f4ee");
    }
    ["mint", "plum", "rust"].forEach((look, i) => drawNimp(ctx, left + 12 + i * 24, F, look, t, { back: true, mood: s.n % 3 === i && t - s.at < 1.4 ? "wave" : "" }));
  } },
  // A record goes along the school's own cable with the internet crossed out
  sync: { wall: "#a9b8e0", at: (W) => SHAFT + 16 + (W - SHAFT - 34) / 4, draw({ box, W, F, t, s }) {
    const gap = (W - SHAFT - 34) / 2, xs = [0, 1, 2].map((i) => SHAFT + 6 + i * gap), go = (t - s.at) / 1.4;
    box(W * 0.6, 12, 18, 8, "#fffaf0"); box(W * 0.6 - 4, 16, 26, 6, "#fffaf0");
    for (let i = 0; i < 13; i++) { box(W * 0.6 + 2 + i, 10 + i, 2, 1, "#e2574c"); box(W * 0.6 + 14 - i, 10 + i, 2, 1, "#e2574c"); }
    box(xs[0] + 9, F - 2, gap * 2, 2, "#3a3346");
    xs.forEach((x, i) => {
      drawTable(box, x, F, 20); drawScreen(box, x + 3, F - 25, "#dff3f0");
      const seen = s.n - (t - s.at < i * 0.7 ? 1 : 0);
      for (let k = 0; k < (seen > 0 ? (seen - 1) % 5 + 1 : 0); k++) box(x + 5 + k * 2, F - 22, 1, 4, ["#e2574c", "#3b7dd8", "#f0a929", "#4c9f70", "#9a5bb0"][k]);
    });
    if (go > 0 && go < 1) box(xs[0] + 8 + gap * 2 * go, F - 6, 5, 5, "#f0a929");
  } },
  // Partners light up on a map, and the chart grows with them
  map: { wall: "#e8c08a", at: (W) => W - 18, draw({ box, W, F, t, s }) {
    const left = SHAFT + 8, wide = W - left - 38, n = 1 + s.n % 6, home = { x: left + Math.min(wide - 10, 58), y: 28 };
    box(left, 8, wide, 33, "#7b4f34"); box(left + 2, 10, wide - 4, 29, "#cfe8f3");
    [[4, 4, 18, 8], [10, 12, 8, 11], [32, 3, 14, 7], [34, 10, 10, 13], [48, 4, 22, 10], [62, 16, 10, 6]].forEach(([x, y, w, h]) => { if (x + w < wide - 6) box(left + 2 + x, 10 + y, w, h, "#8cc08a"); });
    [[12, 8], [38, 7], [14, 20], [54, 9], [38, 18], [66, 20]].filter(([x]) => x < wide - 8).slice(0, n).forEach(([x, y], i, all) => {
      const a = left + 2 + x, b = 10 + y, part = i === all.length - 1 ? Math.min(1, (t - s.at) / 0.6) : 1;
      for (let k = 0; k < 14 * part; k++) box(a + (home.x - a) * k / 14, b + (home.y - b) * k / 14 - Math.sin(k / 14 * Math.PI) * 5, 1, 1, "#9a5bb0");
      box(a - 1, b - 1, 3, 3, "#e2574c");
    });
    box(home.x - 1, home.y - 1, 4, 4, "#f0a929");
    drawTable(box, left + 4, F, 30);
    box(left + 7, F - 29, 24, 14, "#3a3346"); box(left + 8, F - 28, 22, 11, "#fffaf0"); box(left + 17, F - 15, 4, 2, "#3a3346");
    [4, 7, 5, 9, 6].forEach((h, i) => { const tall = Math.max(1, h * (0.3 + n * 0.11)); box(left + 10 + i * 4, F - 18 - tall, 3, tall, "#3b7dd8"); });
  } },
  // A ticket goes through the desk and lands solved
  tickets: { wall: "#c9a3c4", at: (W) => W * 0.52, draw({ box, W, F, t, s }) {
    const left = SHAFT + 6, desk = W * 0.52 - 15, go = (t - s.at) / 1.2;
    const card = (x, y, done) => { box(x, y, 15, 8, "#fffaf0"); box(x, y, 3, 8, done ? "#4c9f70" : "#e2574c"); box(x + 5, y + 2, 8, 1, "#a49dba"); box(x + 5, y + 5, 5, 1, "#a49dba"); };
    box(left, F - 10, 22, 10, "#7b4f34"); box(W - 28, F - 10, 22, 10, "#3f7a5c");
    for (let i = 0; i < 5 - s.n % 5; i++) card(left + 3 + (i % 2), F - 17 - i * 6, false);
    for (let i = 0; i < s.n % 5 - (go < 1 ? 1 : 0); i++) card(W - 25 + (i % 2), F - 17 - i * 6, true);
    drawTable(box, desk, F, 30); drawScreen(box, desk + 8, F - 25, go > 0.35 && go < 0.7 ? "#f0c24a" : "#cfe8f3");
    if (go < 1) card(left + 3 + (W - 28 - left) * go, F - 22 - Math.sin(go * Math.PI) * 24, go > 0.5);
  } },
  // Grades leave the database and come out as a printed card
  print: { wall: "#8fc7d8", at: (W) => W * 0.46, draw({ box, W, F, t, s }) {
    const left = SHAFT + 6, go = Math.min(1, (t - s.at) / 1.1), x = W - 50;
    [0, 8, 16].forEach((y) => { box(left, F - 24 + y, 20, 7, "#7a6fa3"); box(left, F - 24 + y, 20, 2, "#a99fd0"); });
    box(left + 20, F - 3, x - left - 20, 2, "#3a3346");
    if (go < 1) box(left + 20 + (x - left - 24) * go, F - 6, 5, 5, "#f0a929");
    if (s.n) {
      const a = x + 9, tall = Math.round(24 * go), b = F - 24 - tall;
      box(a, b, 22, tall, "#fffaf0");
      if (tall > 6) box(a + 2, b + 2, 18, 3, ["#3b7dd8", "#4c9f70", "#9a5bb0"][s.n % 3]);
      for (let k = 0; k < Math.floor((tall - 8) / 4); k++) { box(a + 2, b + 8 + k * 4, 10, 1, "#a49dba"); box(a + 15, b + 8 + k * 4, 4, 1, "#e2574c"); }
    }
    box(x, F - 24, 40, 18, "#d9d4e6"); box(x, F - 24, 40, 4, "#a49dba"); box(x + 31, F - 16, 4, 4, go < 1 ? "#f0a929" : "#4c9f70");
    box(x + 4, F - 6, 6, 6, "#6b6777"); box(x + 30, F - 6, 6, 6, "#6b6777");
  } },
};
