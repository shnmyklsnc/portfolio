// The choir: four sections sing a short chorale under the pixel Shan. A press on a section hushes it or brings it back.
(() => {
  const canvas = document.getElementById("choir"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 150, FLOOR = 112;
  const button = document.getElementById("sing"), toggles = [...document.querySelectorAll("#sections button")];
  const PARTS = [
    { kind: "soprano", color: "#e2574c", pan: -0.55, hair: ["#8a4f86", "#2a2030", "#c05c3c"] },
    { kind: "alto", color: "#f0a929", pan: -0.2, hair: ["#2a2030", "#3f8f7a", "#8a4f86"] },
    { kind: "tenor", color: "#4c9f70", pan: 0.2, hair: ["#c05c3c", "#2a2030", "#d9d4e6"] },
    { kind: "bass", color: "#3b7dd8", pan: 0.55, hair: ["#2a2030", "#d9d4e6", "#3f8f7a"] },
  ];
  const events = CHORALE.flatMap((chord, i) => chord.map((midi, part) => ({ beat: i * 2, long: 2, midi, part })));
  const skins = ["#f4d1ae", "#e6b48d", "#d9a57f"];
  PARTS.forEach((p, i) => {
    p.on = true;
    p.hair.forEach((hair, k) => { NIMPS[`${p.kind}${k}`] = { hair, skin: skins[(i + k) % 3], shirt: p.color, shoe: "#231a35" }; });
  });
  let song = null, open = 0;

  function toggle(i) {
    // Before the song a press lets the section be heard alone, and in it a press hushes it
    PARTS[i].on = song ? !PARTS[i].on : true;
    toggles[i].setAttribute("aria-pressed", PARTS[i].on);
    PARTS[i].line?.set({ pan: PARTS[i].pan, gain: PARTS[i].on ? 1.7 : 0, wet: 0.5 });
    if (!song) SOUND.phrase([[0, 1, PARTS[i].kind, CHORALE[0][i]]], { pan: PARTS[i].pan, gain: 1.7, wet: 0.5 });
  }
  toggles.forEach((b, i) => b.addEventListener("click", () => toggle(i)));
  button.addEventListener("click", () => {
    if (song) { song.stop(); return; }
    PARTS.forEach((p) => { p.line = SOUND.channel({ pan: p.pan, gain: p.on ? 1.7 : 0, wet: 0.5 }); });
    song = SOUND.loop({ events, beats: 16, bpm: 76, sing: (part) => ({ line: PARTS[part].line, kind: PARTS[part].kind }), ended: () => {
      song = null;
      button.textContent = "Sing";
      PARTS.forEach((p) => { p.line.set({ gain: 0, wet: 0 }); p.line.close(); p.line = null; });
    } });
    button.textContent = "Stop";
  });

  const place = (i, k) => {
    const W = canvas.width, gap = Math.min(20, (W - 24) / 14), mid = W / 2 + (i - 1.5) * gap * 3.5;
    return { x: Math.round(mid + (k - 1) * gap), y: FLOOR - 26 - (k === 1 ? 9 : 0) };
  };
  canvas.addEventListener("click", (event) => {
    const p = spotOn(canvas, event), i = PARTS.findIndex((_, s) => p.x > place(s, 0).x - 10 && p.x < place(s, 2).x + 10);
    if (i >= 0 && p.y < FLOOR) toggle(i);
  });

  fitCanvas(canvas, H);
  whileVisible(canvas, (dt, t) => {
    const W = canvas.width, beat = song ? song.beat() : -1, now = song ? Math.floor(beat / 2) : -1;
    open = song && beat % 2 < 1.75 ? 1 : 0;
    // Hall, curtains and risers
    box(0, 0, W, FLOOR, "#5b2f4a"); for (let x = 0; x < W; x += 9) box(x, 0, 3, FLOOR, "#4c2640");
    box(W * 0.12, 14, W * 0.76, FLOOR, "#f3e2c4"); box(W * 0.12, 14, W * 0.76, 3, "#d9bf94");
    [0.2, 0.36, 0.52, 0.68].forEach((u) => { box(W * u, 24, W * 0.1, 26, "#e4cfa8"); box(W * u + 2, 26, W * 0.1 - 4, 22, "#ecd9b6"); });
    box(0, 0, W, 9, "#7a3e5f"); for (let x = 4; x < W; x += 16) box(x, 9, 9, 4, "#7a3e5f");
    box(0, FLOOR - 26, W, 14, "#a86b42"); box(0, FLOOR - 12, W, 12, "#8a5434"); box(0, FLOOR, W, H, "#c98f58"); box(0, FLOOR - 26, W, 1, "#c98f58"); box(0, FLOOR - 12, W, 1, "#a86b42");

    [1, 0, 2].forEach((k) => PARTS.forEach((p, i) => {
      const { x, y } = place(i, k), sings = open && p.on;
      ctx.globalAlpha = p.on ? 1 : 0.35;
      drawNimp(ctx, x, y, `${p.kind}${k}`, t);
      box(x - 6, y - 8, 12, 9, p.color); box(x - 6, y, 12, 1, "rgba(35,26,53,.3)");
      box(x - 5, y - 7, 10, 5, "#fffaf0"); box(x, y - 7, 1, 5, "#c9bfd6");
      if (sings) box(x - 1, y - 11 - Math.round(Math.sin(t * 2 + x) * 0.6), 3, 2, "#8a2f3c");
      ctx.globalAlpha = 1;
    }));

    // The conductor, his back to us
    const cx = Math.round(W / 2), up = beat >= 0 && beat % 1 < 0.45;
    box(cx - 14, FLOOR + 8, 28, 4, "#7b4f34"); box(cx - 14, FLOOR + 12, 28, 4, "#5e3a26");
    drawNimp(ctx, cx, FLOOR + 9, "shan", t, { back: true, mood: up ? "wave" : "" });
    box(cx + 9, FLOOR + (up ? -18 : -6), 1, 6, "#fffaf0");

    // The score, a line for each section
    const left = 8, wide = W - 16, top = FLOOR + 19;
    box(left, top, wide, 16, "#fffaf0");
    CHORALE.forEach((chord, i) => chord.forEach((midi, part) => {
      ctx.globalAlpha = PARTS[part].on ? 1 : 0.2;
      box(left + wide * i / 8 + 1, top + 14 - (midi - 45) * 0.42, wide / 8 - 2, i === now ? 2 : 1, PARTS[part].color);
    }));
    ctx.globalAlpha = 1;
    if (beat >= 0) box(left + wide * beat / 16, top - 1, 1, 18, "#231a35");
  });
})();
