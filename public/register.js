// The anniversary desk: each guest hands in a payment slip, it is checked, and the guest joins the choir.
(() => {
  const canvas = document.getElementById("register"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 92, F = H - 8;
  const button = document.getElementById("check-in"), count = document.getElementById("checked");
  const looks = ["rust", "plum", "mint", "slate"];
  let guests = [], inside = 0, next = 0, since = 9;

  const come = () => guests.push({ look: looks[next++ % 4], x: canvas.width + 14, ok: false, walk: 0 });
  button.addEventListener("click", () => {
    const first = guests.find((g) => !g.ok);
    if (!first || since < 0.8) return;
    first.ok = true;
    since = 0;
    SOUND.phrase([[0, 0.3, "piano", 76], [0.12, 0.5, "piano", 83]]);
  });

  fitCanvas(canvas, H, (W) => { if (!guests.length) for (let i = 0; i < 4; i++) { come(); guests[i].x = W * 0.56 + 14 + i * 20; } });
  whileVisible(canvas, (dt, t) => {
    since += dt;
    const W = canvas.width, desk = W * 0.42;
    guests.filter((g) => !g.ok).forEach((g, i) => { g.to = W * 0.56 + 14 + i * 20; });
    guests.forEach((g) => {
      if (g.ok) g.to = -16;
      const dx = g.to - g.x, step = Math.min(Math.abs(dx), (g.ok ? 46 : 26) * dt);
      if (g.ok && since < 0.7) return;
      g.x = PIXEL_STILL ? g.to : g.x + Math.sign(dx) * step;
      g.walk = Math.abs(dx) > 1 ? g.walk + dt * 11 : 0;
      g.face = Math.sign(dx);
    });
    const left = guests.filter((g) => g.ok && g.x <= 12 + Math.min(inside, 5) * 12).length;
    if (left) { guests = guests.filter((g) => !(g.ok && g.x <= 12 + Math.min(inside, 5) * 12)); inside += left; count.textContent = `${inside} checked`; come(); }

    box(0, 0, W, H, "#f1d9e2"); box(0, 58, W, H, "#d8b48c"); for (let y = 58; y < H; y += 11) box(0, y, W, 1, "#c8a179");
    box(8, 8, W - 16, 13, "#a5413a"); for (let x = 12; x < W - 14; x += 12) { box(x, 21, 6, 3, "#a5413a"); }
    for (let i = 0; i < Math.min(inside, 6); i++) drawNimp(ctx, 12 + i * 12, F - 14 + (i % 2) * 7, looks[i % 4], t);
    guests.filter((g) => g.ok).forEach((g) => drawNimp(ctx, g.x, F - 2, g.look, t, { walk: g.walk, face: g.walk ? g.face : 0 }));
    drawNimp(ctx, desk - 2, F - 8, "shan", t, { mood: since < 0.7 ? "type" : "" });
    drawTable(box, desk - 18, F, 36); drawScreen(box, desk - 12, F - 25, since < 0.7 ? "#8fe0b4" : "#cfe8f3");
    guests.filter((g) => !g.ok).forEach((g) => { drawNimp(ctx, g.x, F, g.look, t, { walk: g.walk, face: g.walk ? g.face : 0 }); box(g.x - 13, F - 11, 5, 7, "#fffaf0"); box(g.x - 12, F - 9, 3, 1, "#a49dba"); });
    if (since < 1.1) { const y = F - 40 - since * 6; box(desk + 2, y, 13, 11, "#fffaf0"); box(desk + 4, y + 5, 2, 2, "#2f7a52"); box(desk + 6, y + 7, 2, 2, "#2f7a52"); box(desk + 8, y + 5, 2, 2, "#2f7a52"); box(desk + 10, y + 3, 2, 2, "#2f7a52"); }
  });
})();
