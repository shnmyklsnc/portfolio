// A list as a building: each row is a floor, drawn by FLOORS (floors-work.js or floors-music.js).
// The pixel Shan rides the elevator to the floor being read, and the lights come on there.
(() => {
  const floors = [...document.querySelectorAll(".jobs li")].map((row) => {
    const canvas = row.querySelector(".floor canvas");
    return { row, canvas, ctx: canvas.getContext("2d"), scene: row.dataset.scene, s: { n: 0, at: -9 }, lit: 0, next: 0 };
  });
  const RIDE = 520, WALK = 34;
  const shan = { on: 0, x: 40, walk: 0, face: 0, riding: false };
  let carY = null, want = 0, hovered = -1, stepped = 0;

  const bottom = (f) => f.canvas.getBoundingClientRect().bottom + scrollY;
  const spot = (i) => Math.round(FLOORS[floors[i].scene].at(floors[i].canvas.width));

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

  // A visitor's press also plays the floor's phrase, if it has one
  function play(f) {
    press(f);
    const notes = FLOORS[f.scene].sound?.(f.s.n);
    if (notes) SOUND.phrase(notes, { gain: 1.2, wet: 0.4 });
  }

  function draw(f, i, dt, t) {
    if (t !== stepped) { moveShan(dt); stepped = t; }
    const { ctx, canvas } = f, W = canvas.width, H = canvas.height, F = H - 5, box = brush(ctx);
    const here = shan.on === i && !shan.riding, home = here && want === i && !shan.walk;
    f.lit = PIXEL_STILL ? 1 : Math.max(0, Math.min(1, f.lit + (here ? dt * 3 : -dt * 2)));
    if (home && t > f.next && !PIXEL_STILL) press(f);

    box(0, 0, W, H, FLOORS[f.scene].wall);
    box(SHAFT, F - 4, W, 4, "rgba(35,26,53,.18)");
    FLOORS[f.scene].draw({ box, ctx, W, F, t, s: f.s });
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
    f.canvas.addEventListener("click", () => play(f));
    f.row.querySelector("button")?.addEventListener("click", () => play(f));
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
