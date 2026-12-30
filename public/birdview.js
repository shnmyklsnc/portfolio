// Birdview's idea: find people in a camera view, map the point between their hips to the floor plan with a homography,
// and sum a Gaussian around each point into a heatmap.
(() => {
  const camera = document.getElementById("camera"), plan = document.getElementById("plan");
  const cam = camera.getContext("2d"), map = plan.getContext("2d");
  const H = 110, CELL = 4, looks = ["mint", "plum", "rust", "slate"];
  const people = Array.from({ length: 13 }, (_, i) => ({ look: looks[i % 4], u: 0.08 + Math.random() * 0.84, v: 0.08 + Math.random() * 0.84, walk: 0, face: 0, rest: 0, to: null }));
  let pointer = null, toCamera = null, toPlan = null;

  // The homography from the unit square, the plan, to the four corners of the floor in the camera view, and its inverse
  function calibrate(W) {
    const [p0, p1, p2, p3] = [[W * 0.27, 34], [W * 0.76, 30], [W * 1.02, 106], [W * -0.03, 108]];
    const sx = p0[0] - p1[0] + p2[0] - p3[0], sy = p0[1] - p1[1] + p2[1] - p3[1];
    const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], d = dx1 * dy2 - dx2 * dy1;
    const m = (sx * dy2 - dx2 * sy) / d, n = (dx1 * sy - sx * dy1) / d;
    const a = p1[0] - p0[0] + m * p1[0], b = p3[0] - p0[0] + n * p3[0], c = p0[0];
    const e = p1[1] - p0[1] + m * p1[1], f = p3[1] - p0[1] + n * p3[1], g = p0[1];
    toCamera = [a, b, c, e, f, g, m, n, 1];
    toPlan = [f - g * n, c * n - b, b * g - c * f, g * m - e, a - c * m, c * e - a * g, e * n - f * m, b * m - a * n, a * f - b * e];
  }
  function warp(h, x, y) {
    const w = h[6] * x + h[7] * y + h[8];
    return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
  }

  function heat(v) {
    const stops = [[59, 108, 216], [79, 190, 200], [246, 200, 76], [226, 87, 76]], at = Math.min(2.999, v * 3), i = Math.floor(at);
    return stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * (at - i))).join(",");
  }

  function move(dt) {
    people.forEach((p, i) => {
      p.to ||= { u: 0.06 + Math.random() * 0.88, v: 0.06 + Math.random() * 0.88 };
      const follows = pointer && i % 5, turn = i * 2.4;
      const to = follows ? { u: pointer.x + Math.cos(turn) * (0.04 + i * 0.008), v: pointer.y + Math.sin(turn) * (0.05 + i * 0.01) } : p.to;
      const du = to.u - p.u, dv = to.v - p.v, far = Math.hypot(du, dv);
      if (far < 0.015 || PIXEL_STILL) {
        p.walk = 0;
        p.rest -= dt;
        if (p.rest <= 0) { p.rest = 1 + Math.random() * 3; p.to = null; }
        return;
      }
      const step = Math.min(far, (follows ? 0.3 : 0.11) * dt);
      p.u = Math.max(0.03, Math.min(0.97, p.u + du / far * step));
      p.v = Math.max(0.03, Math.min(0.97, p.v + dv / far * step));
      p.walk += dt * 10;
      p.face = Math.sign(du);
    });
  }

  fitCanvas(camera, H, calibrate);
  fitCanvas(plan, H);

  whileVisible(camera, (dt, t) => {
    move(dt);
    const W = camera.width, box = brush(cam);
    box(0, 0, W, H, "#b9c4d8"); box(0, 32, W, H, "#98a5be");
    cam.fillStyle = "#e9e2d2";
    cam.beginPath();
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v]) => { const p = warp(toCamera, u, v); cam.lineTo(p.x, p.y); });
    cam.fill();
    for (let k = 0; k <= 6; k++) for (let j = 0; j <= 60; j++) {
      const a = warp(toCamera, k / 6, j / 60), b = warp(toCamera, j / 60, k / 6);
      box(a.x, a.y, 1, 1, "#cbc1ab"); box(b.x, b.y, 1, 1, "#cbc1ab");
    }
    box(W * 0.42, 7, W * 0.2, 15, "#dff1fa"); box(W * 0.52, 7, 1, 15, "#b9c4d8");
    [...people].sort((a, b) => a.v - b.v).forEach((p) => {
      const s = warp(toCamera, p.u, p.v), size = 0.72 + p.v * 0.6, w = Math.round(20 * size), tall = Math.round(23 * size);
      const x = Math.round(s.x - w / 2), y = Math.round(s.y - tall);
      cam.save();
      cam.translate(Math.round(s.x), Math.round(s.y));
      cam.scale(size, size);
      drawNimp(cam, 0, 0, p.look, t, { walk: p.walk, face: p.walk ? p.face : 0 });
      cam.restore();
      [[x, y, w, 1], [x, y + tall, w, 1], [x, y, 1, tall], [x + w, y, 1, tall + 1]].forEach((edge) => box(...edge, "#17a589"));
      box(s.x - 1, s.y - 7 * size, 3, 3, "#e2574c");
    });
  });

  whileVisible(plan, () => {
    const W = plan.width, box = brush(map), dots = people.map((p) => ({ x: 4 + p.u * (W - 8), y: 4 + p.v * (H - 8) }));
    box(0, 0, W, H, "#fbf7ec");
    for (let y = 0; y < H; y += CELL) for (let x = 0; x < W; x += CELL) {
      let sum = 0;
      for (const p of dots) sum += Math.exp(-((x + 2 - p.x) ** 2 + (y + 2 - p.y) ** 2) / 300);
      if (sum > 0.22) box(x, y, CELL, CELL, `rgba(${heat(Math.min(1, sum / 3.2))},.75)`);
    }
    [[0, 0, W, 3], [0, H - 3, W, 3], [0, 0, 3, H], [W - 3, 0, 3, H], [W * 0.4, 0, 3, 30], [W * 0.4, H - 26, 3, 26]].forEach((edge) => box(...edge, "#4a3f5c"));
    dots.forEach((p) => { box(p.x - 2, p.y - 2, 4, 4, "#fffaf0"); box(p.x - 1, p.y - 1, 2, 2, "#231a35"); });
  });

  plan.addEventListener("pointermove", (event) => {
    const p = spotOn(plan, event);
    pointer = { x: p.x / plan.width, y: p.y / plan.height };
  });
  camera.addEventListener("pointermove", (event) => {
    const p = spotOn(camera, event), q = warp(toPlan, p.x, p.y);
    pointer = p.y > 36 && q.y > 0 && q.y < 1.1 ? q : null;
  });
  [plan, camera].forEach((c) => c.addEventListener("pointerleave", () => { pointer = null; people.forEach((p) => { p.to = null; }); }));
})();
