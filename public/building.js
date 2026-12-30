// The experience as a building: each job is a floor with a drawing of the work.
// The pixel Shan rides the elevator to the floor being read, and the lights come on there.
(() => {
  const floors = [...document.querySelectorAll(".jobs li")].map((row) => {
    const canvas = row.querySelector(".floor canvas");
    return { row, canvas, ctx: canvas.getContext("2d"), scene: row.dataset.scene, s: { n: 0, at: -9 }, lit: 0, next: 0 };
  });
  const SHAFT = 22, RIDE = 520, WALK = 34;
  const shan = { on: 0, x: 40, walk: 0, face: 0, riding: false };
  let carY = null, want = 0, hovered = -1, stepped = 0;

  const bottom = (f) => f.canvas.getBoundingClientRect().bottom + scrollY;
  const wall = { teach: "#8fc1a9", sync: "#a9b8e0", map: "#e8c08a", tickets: "#c9a3c4", print: "#8fc7d8", school: "#e0a58f" };
  const place = { teach: (W) => W - 18, sync: (W) => SHAFT + 16 + (W - SHAFT - 34) / 4, map: (W) => W - 18, tickets: (W) => W * 0.52, print: (W) => W * 0.46, school: (W) => W * 0.6 };

  function table(box, x, y, w) {
    box(x, y - 13, w, 3, "#a86b42"); box(x, y - 10, w, 5, "#8a5434");
    box(x + 1, y - 5, 3, 5, "#6b3f27"); box(x + w - 4, y - 5, 3, 5, "#6b3f27");
  }
  function screen(box, x, y, color) { box(x, y, 14, 10, "#3a3346"); box(x + 1, y + 1, 12, 7, color); box(x + 5, y + 10, 4, 2, "#3a3346"); }

  // Each scene draws itself. s.n counts the presses and s.at is the time of the last one; F is the floor line.
  const scenes = {
    // A linked list grows on the board, and a student raises a hand
    teach({ box, ctx, W, F, t, s }) {
      const left = SHAFT + 10, wide = W - left - 34, room = Math.max(2, Math.floor((wide - 6) / 17)), n = 1 + s.n % room;
      box(left, 8, wide, 28, "#7b4f34"); box(left + 2, 10, wide - 4, 24, "#2f5d50");
      for (let i = 0; i < n; i++) {
        const x = left + 6 + i * 17, chalk = i === n - 1 && t - s.at < 0.6 ? "#f0c24a" : "#e9f4ee";
        box(x, 17, 11, 9, chalk); box(x + 1, 18, 9, 7, "#2f5d50"); box(x + 3, 20, 3, 3, chalk);
        if (i < n - 1) box(x + 11, 21, 6, 1, "#e9f4ee");
      }
      ["mint", "plum", "rust"].forEach((look, i) => drawNimp(ctx, left + 12 + i * 24, F, look, t, { back: true, mood: s.n % 3 === i && t - s.at < 1.4 ? "wave" : "" }));
    },
    // A record goes along the school's own cable with the internet crossed out
    sync({ box, W, F, t, s }) {
      const gap = (W - SHAFT - 34) / 2, xs = [0, 1, 2].map((i) => SHAFT + 6 + i * gap), go = (t - s.at) / 1.4;
      box(W * 0.6, 12, 18, 8, "#fffaf0"); box(W * 0.6 - 4, 16, 26, 6, "#fffaf0");
      for (let i = 0; i < 13; i++) { box(W * 0.6 + 2 + i, 10 + i, 2, 1, "#e2574c"); box(W * 0.6 + 14 - i, 10 + i, 2, 1, "#e2574c"); }
      box(xs[0] + 9, F - 2, gap * 2, 2, "#3a3346");
      xs.forEach((x, i) => {
        table(box, x, F, 20); screen(box, x + 3, F - 25, "#dff3f0");
        const seen = s.n - (t - s.at < i * 0.7 ? 1 : 0);
        for (let k = 0; k < (seen > 0 ? (seen - 1) % 5 + 1 : 0); k++) box(x + 5 + k * 2, F - 22, 1, 4, ["#e2574c", "#3b7dd8", "#f0a929", "#4c9f70", "#9a5bb0"][k]);
      });
      if (go > 0 && go < 1) box(xs[0] + 8 + gap * 2 * go, F - 6, 5, 5, "#f0a929");
    },
    // Partners light up on a map, and the chart grows with them
    map({ box, W, F, t, s }) {
      const left = SHAFT + 8, wide = W - left - 38, n = 1 + s.n % 6, home = { x: left + Math.min(wide - 10, 58), y: 28 };
      box(left, 8, wide, 33, "#7b4f34"); box(left + 2, 10, wide - 4, 29, "#cfe8f3");
      [[4, 4, 18, 8], [10, 12, 8, 11], [32, 3, 14, 7], [34, 10, 10, 13], [48, 4, 22, 10], [62, 16, 10, 6]].forEach(([x, y, w, h]) => { if (x + w < wide - 6) box(left + 2 + x, 10 + y, w, h, "#8cc08a"); });
      [[12, 8], [38, 7], [14, 20], [54, 9], [38, 18], [66, 20]].filter(([x]) => x < wide - 8).slice(0, n).forEach(([x, y], i, all) => {
        const a = left + 2 + x, b = 10 + y, part = i === all.length - 1 ? Math.min(1, (t - s.at) / 0.6) : 1;
        for (let k = 0; k < 14 * part; k++) box(a + (home.x - a) * k / 14, b + (home.y - b) * k / 14 - Math.sin(k / 14 * Math.PI) * 5, 1, 1, "#9a5bb0");
        box(a - 1, b - 1, 3, 3, "#e2574c");
      });
      box(home.x - 1, home.y - 1, 4, 4, "#f0a929");
      table(box, left + 4, F, 30);
      box(left + 7, F - 29, 24, 14, "#3a3346"); box(left + 8, F - 28, 22, 11, "#fffaf0"); box(left + 17, F - 15, 4, 2, "#3a3346");
      [4, 7, 5, 9, 6].forEach((h, i) => { const tall = Math.max(1, h * (0.3 + n * 0.11)); box(left + 10 + i * 4, F - 18 - tall, 3, tall, "#3b7dd8"); });
    },
    // A ticket goes through the desk and lands solved
    tickets({ box, W, F, t, s }) {
      const left = SHAFT + 6, desk = W * 0.52 - 15, go = (t - s.at) / 1.2;
      const card = (x, y, done) => { box(x, y, 15, 8, "#fffaf0"); box(x, y, 3, 8, done ? "#4c9f70" : "#e2574c"); box(x + 5, y + 2, 8, 1, "#a49dba"); box(x + 5, y + 5, 5, 1, "#a49dba"); };
      box(left, F - 10, 22, 10, "#7b4f34"); box(W - 28, F - 10, 22, 10, "#3f7a5c");
      for (let i = 0; i < 5 - s.n % 5; i++) card(left + 3 + (i % 2), F - 17 - i * 6, false);
      for (let i = 0; i < s.n % 5 - (go < 1 ? 1 : 0); i++) card(W - 25 + (i % 2), F - 17 - i * 6, true);
      table(box, desk, F, 30); screen(box, desk + 8, F - 25, go > 0.35 && go < 0.7 ? "#f0c24a" : "#cfe8f3");
      if (go < 1) card(left + 3 + (W - 28 - left) * go, F - 22 - Math.sin(go * Math.PI) * 24, go > 0.5);
    },
    // Grades leave the database and come out as a printed card
    print({ box, W, F, t, s }) {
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
    },
    // The ground floor: a library and a diploma
    school({ box, W, F }) {
      const left = SHAFT + 8, tall = Math.floor((F - 14) / 3), x = W - 34;
      box(left, 12, 44, F - 12, "#7b4f34");
      for (let r = 0; r < 3; r++) {
        const y = 14 + r * tall;
        box(left + 2, y, 40, tall - 3, "#4e3040");
        for (let k = 0; k < 9; k++) { const h = Math.min(tall - 4, 8 + (k * 7 + r) % 4); box(left + 4 + k * 4, y + tall - 3 - h, 3, h, ["#e2574c", "#3b7dd8", "#f0a929", "#4c9f70", "#9a5bb0"][(k + r * 2) % 5]); }
      }
      box(x, 12, 24, 17, "#7b4f34"); box(x + 2, 14, 20, 13, "#fffaf0"); box(x + 5, 17, 14, 1, "#a49dba"); box(x + 5, 20, 10, 1, "#a49dba"); box(x + 14, 22, 4, 4, "#e2574c");
      box(W - 16, F - 7, 8, 7, "#c05c3c"); box(W - 15, F - 15, 2, 8, "#4f9457"); box(W - 11, F - 19, 2, 12, "#4f9457");
    },
  };

  const spot = (i) => Math.round(place[floors[i].scene](floors[i].canvas.width));

  // The floor being pointed at, or the one nearest the middle of the screen
  function choose() {
    if (hovered >= 0) return hovered;
    let best = 0, near = Infinity;
    floors.forEach((f, i) => {
      const r = f.canvas.getBoundingClientRect(), far = Math.abs((r.top + r.bottom - innerHeight) / 2);
      if (far < near) { near = far; best = i; }
    });
    return best;
  }

  function moveShan(dt) {
    want = choose();
    const goal = bottom(floors[want]);
    if (carY === null || PIXEL_STILL) { carY = goal; Object.assign(shan, { on: want, x: spot(want), walk: 0, riding: false }); return; }
    if (!shan.riding) carY = bottom(floors[shan.on]);
    const walkTo = (x) => {
      const dx = x - shan.x;
      if (Math.abs(dx) < 1) { shan.walk = 0; shan.face = 0; return true; }
      shan.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK * dt);
      shan.walk += dt * 11;
      shan.face = Math.sign(dx);
      return false;
    };
    if (shan.riding) {
      const dy = goal - carY;
      carY += Math.sign(dy) * Math.min(Math.abs(dy), Math.max(RIDE, Math.abs(dy) * 1.5) * dt);
      if (Math.abs(goal - carY) < 1) { shan.riding = false; shan.on = want; }
    } else if (want === shan.on) walkTo(spot(want));
    else if (walkTo(11)) shan.riding = true;
  }

  function press(f) {
    f.s.n += 1;
    f.s.at = performance.now() / 1000;
    f.next = f.s.at + 5;
  }

  function draw(f, i, dt, t) {
    if (t !== stepped) { moveShan(dt); stepped = t; }
    const { ctx, canvas } = f, W = canvas.width, H = canvas.height, F = H - 5, box = brush(ctx);
    const here = shan.on === i && !shan.riding, home = here && want === i && !shan.walk;
    f.lit = PIXEL_STILL ? 1 : Math.max(0, Math.min(1, f.lit + (here ? dt * 3 : -dt * 2)));
    if (home && t > f.next && !PIXEL_STILL) press(f);

    box(0, 0, W, H, wall[f.scene]);
    box(SHAFT, F - 4, W, 4, "rgba(35,26,53,.18)");
    scenes[f.scene]({ box, ctx, W, F, t, s: f.s });
    if (here && shan.x > SHAFT - 4) drawNimp(ctx, shan.x, F, "shan", t, { walk: shan.walk, face: shan.face, mood: home && t - f.s.at < 0.9 ? "wave" : "" });
    box(SHAFT, 0, W - SHAFT, F, `rgba(28,18,52,${0.24 * (1 - f.lit)})`);

    // The shaft, the car and the slab under the floor
    box(0, 0, SHAFT, H, "#3a3052"); box(SHAFT - 2, 0, 2, H, "#231a35"); box(10, 0, 1, H, "#6b5f8a");
    box(0, F, W, 5, "#4a3d63"); box(0, F, W, 1, "#6b5f8a"); box(W - 4, 0, 4, H, "#4a3d63");
    const y = Math.round((carY - scrollY - canvas.getBoundingClientRect().bottom) / canvas.scale) + F;
    if (y > -6 && y < H + 34) {
      box(1, y - 30, 19, 31, "#f0a929"); box(3, y - 28, 15, 27, "#fdeecb");
      if (shan.riding || (here && shan.x <= SHAFT - 4)) drawNimp(ctx, 10, y, "shan", t);
    }
  }

  floors.forEach((f, i) => {
    fitCanvas(f.canvas, null);
    whileVisible(f.canvas, (dt, t) => draw(f, i, dt, t));
    f.row.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") hovered = i; });
    f.row.addEventListener("pointerleave", () => { hovered = -1; });
    f.canvas.addEventListener("click", () => press(f));
    f.row.querySelector("button")?.addEventListener("click", () => press(f));
  });

  const roof = document.getElementById("roof");
  fitCanvas(roof, 30, (W) => {
    const box = brush(roof.getContext("2d")), pole = Math.round(W / 2);
    box(0, 25, W, 5, "#4a3d63"); box(0, 25, W, 1, "#6b5f8a");
    box(4, 13, 16, 12, "#6b5f8a"); box(2, 11, 20, 2, "#4a3d63");
    box(W - 30, 10, 18, 11, "#c05c3c"); box(W - 32, 8, 22, 2, "#8a3f28"); box(W - 28, 21, 2, 4, "#4a3d63"); box(W - 16, 21, 2, 4, "#4a3d63");
    box(pole, 2, 1, 23, "#4a3d63"); box(pole + 1, 2, 14, 4, "#3b6cd8"); box(pole + 1, 6, 14, 4, "#e2574c");
    box(pole + 1, 3, 2, 6, "#fffaf0"); box(pole + 3, 4, 2, 4, "#fffaf0"); box(pole + 5, 5, 1, 2, "#fffaf0"); box(pole + 2, 5, 2, 2, "#f0c24a");
  });

  const sky = document.getElementById("clouds");
  const clouds = Array.from({ length: 9 }, (_, i) => ({ x: (i * 0.37) % 1, y: (i + 0.4) / 9, w: 34 + (i * 13) % 22, v: 2 + i % 3 }));
  fitCanvas(sky, null);
  whileVisible(sky, (dt, t) => {
    const ctx = sky.getContext("2d"), box = brush(ctx), W = sky.width, color = getComputedStyle(sky).color;
    ctx.clearRect(0, 0, W, sky.height);
    clouds.forEach((c) => {
      const x = (c.x * (W + 80) + (PIXEL_STILL ? 0 : t * c.v)) % (W + 80) - 60, y = c.y * sky.height;
      box(x, y, c.w, 6, color); box(x + 5, y - 4, c.w - 14, 4, color); box(x + 10, y - 7, c.w - 28, 3, color);
    });
  });
})();
