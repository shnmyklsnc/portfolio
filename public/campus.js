// The two schools: the pixel Shan studies at VSU, throws the cap in 2025 and walks to UPLB in 2026. A click starts it again.
(() => {
  const canvas = document.getElementById("campus"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 104, F = H - 12;
  const year = document.getElementById("campus-year"), signs = document.querySelectorAll("#campus-tags .sign");
  const STUDY = 4.5, TOSS = 1.8, WALK = 4.5, STAY = 7;
  let clock = PIXEL_STILL ? STUDY + TOSS + WALK + 1 : 0;

  function school(x, wall, roof) {
    box(x - 30, F - 38, 60, 38, wall); box(x - 33, F - 42, 66, 5, roof); box(x - 12, F - 52, 24, 10, wall); box(x - 14, F - 55, 28, 4, roof);
    box(x - 26, F - 27, 52, 1, "rgba(35,26,53,.18)");
    [-25, -13, 6, 18].forEach((a) => { box(x + a, F - 22, 8, 10, "#fffaf0"); box(x + a + 1, F - 21, 6, 8, "#7cc4e8"); });
    box(x - 4, F - 16, 9, 16, "#6b3f27"); box(x + 2, F - 9, 1, 2, "#f0a929");
  }
  function tree(x, tall) { box(x - 1, F - 10, 3, 10, "#7b5a3e"); box(x - 7, F - 10 - tall, 15, tall, "#4f9457"); box(x - 5, F - 14 - tall, 11, 4, "#4f9457"); box(x - 4, F - 8 - tall, 3, 2, "#6fae6a"); }
  function cap(x, y) { box(x - 7, y, 14, 2, "#231a35"); box(x - 4, y + 2, 8, 2, "#231a35"); box(x + 5, y + 2, 1, 4, "#f0a929"); }

  fitCanvas(canvas, H, (W) => signs.forEach((sign, i) => {
    sign.style.left = `${[0.2, 0.8][i] * 100}%`;
    sign.style.top = `${(F - 32.5) / H * 100}%`;
  }));

  whileVisible(canvas, (dt, t) => {
    if (!PIXEL_STILL) clock = (clock + dt) % (STUDY + TOSS + WALK + STAY);
    const W = canvas.width, vsu = W * 0.2, uplb = W * 0.8, from = vsu + 22, to = uplb - 22;
    const tossed = clock - STUDY, walked = Math.max(0, Math.min(1, (tossed - TOSS) / WALK)), there = walked === 1;

    box(0, 0, W, H, "#c9e9f5"); box(0, F, W, H - F, "#6fae6a"); box(0, F + 4, W, 5, "#e2c79c");
    [[0.36, 12, 24], [0.58, 20, 18]].forEach(([u, y, w], i) => { const x = (u * W + (PIXEL_STILL ? 0 : t * (i + 1))) % (W + 30) - 24; box(x, y, w, 5, "#ffffff"); box(x + 5, y - 3, w - 12, 3, "#ffffff"); });
    tree(W * 0.44, 14); tree(W * 0.56, 18);
    school(vsu, "#f3d9a8", "#4c9f70"); school(uplb, "#f1e4d0", "#a5413a");
    if (there) { drawNimp(ctx, uplb + 24, F + 4, "plum", t); drawNimp(ctx, uplb + 8, F + 6, "rust", t); }

    const x = from + (to - from) * walked, mood = tossed < 0 ? "type" : tossed < TOSS || (there && clock % 3 < 1) ? "wave" : "";
    drawNimp(ctx, x, F + 6, "shan", t, { walk: walked > 0 && !there ? clock * 11 : 0, face: walked > 0 && !there ? 1 : 0, mood });
    if (tossed < 0) { box(x - 6, F - 4, 12, 7, "#e2574c"); box(x, F - 4, 1, 7, "#fffaf0"); }
    else if (tossed < TOSS) cap(x, F - 18 - Math.sin(tossed / TOSS * Math.PI) * 34);
    else if (!there) cap(x, F - 18);

    const text = String(tossed < 0 ? 2021 + Math.floor(clock / STUDY * 4) : there ? 2026 : 2025);
    if (year.textContent !== text) year.textContent = text;
  });
  canvas.addEventListener("click", () => { if (!PIXEL_STILL) clock = 0; });
})();
