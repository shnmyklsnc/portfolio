// Stage's idea: a player's seat sets the mixer. Left and right become the pan, and a seat farther back is softer with more room.
(() => {
  const canvas = document.getElementById("stage"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 122, BACK = 34, FRONT = 104;
  const tags = document.getElementById("stage-tags"), button = document.getElementById("stage-play"), mixes = [...document.querySelectorAll("#stage-mixes button")];
  const MIX = { hall: { wide: 0.6, deep: 0.7, room: 0.6 }, film: { wide: 0.95, deep: 0.3, room: 0.4 }, close: { wide: 0.75, deep: 0.1, room: 0.1 } };
  const players = [
    { name: "Violin", kind: "violin", look: "plum", u: 0.2, v: 0.75, color: "#b5552f" },
    { name: "Flute", kind: "flute", look: "mint", u: 0.4, v: 0.35, color: "#cfd6e4" },
    { name: "Horn", kind: "horn", look: "rust", u: 0.62, v: 0.2, color: "#f0a929" },
    { name: "Cello", kind: "cello", look: "slate", u: 0.8, v: 0.75, color: "#8a4a2a" },
  ];
  const events = CHORALE.flatMap(([s, a, t, b], i) => [
    { beat: i * 2, long: 2, midi: s, part: 0 }, { beat: i * 2, long: 0.5, midi: a + 12, part: 1 }, { beat: i * 2 + 0.5, long: 0.5, midi: s, part: 1 },
    { beat: i * 2 + 1, long: 0.5, midi: a + 12, part: 1 }, { beat: i * 2 + 1.5, long: 0.5, midi: t + 12, part: 1 }, { beat: i * 2, long: 2, midi: t, part: 2 }, { beat: i * 2, long: 2, midi: b, part: 3 },
  ]);
  let mix = MIX.hall, song = null, held = null;

  const labels = players.map(() => tags.appendChild(document.createElement("span")));
  const spot = (p) => ({ x: 16 + p.u * (canvas.width - 32), y: BACK + p.v * (FRONT - BACK) });
  function values(p) {
    const far = 1 - p.v;
    return { pan: (p.u - 0.5) * 2 * mix.wide, gain: 1 - far * mix.deep * 0.7, wet: mix.room * (0.35 + far * 0.9) };
  }
  function seat() {
    players.forEach((p, i) => {
      const v = values(p), side = Math.round(v.pan * 63), { x, y } = spot(p);
      labels[i].textContent = `${p.name} ${side < 0 ? `L ${-side}` : side ? `R ${side}` : "C"}`;
      labels[i].style.left = `${x / canvas.width * 100}%`;
      labels[i].style.top = `${(y + 6) / H * 100}%`;
      p.line?.set(v);
    });
  }

  button.addEventListener("click", () => {
    if (song) { song.stop(); return; }
    players.forEach((p) => { p.line = SOUND.channel(values(p)); });
    song = SOUND.loop({ events, beats: 16, bpm: 84, sing: (part) => ({ line: players[part].line, kind: players[part].kind }), ended: () => {
      song = null;
      button.textContent = "Play";
      players.forEach((p) => { p.line.set({ gain: 0, wet: 0 }); p.line.close(); p.line = null; });
    } });
    button.textContent = "Stop";
  });
  mixes.forEach((b) => b.addEventListener("click", () => {
    mix = MIX[b.dataset.mix];
    mixes.forEach((o) => o.setAttribute("aria-pressed", o === b));
    seat();
    if (!song) SOUND.phrase(players.map((p, i) => [0, 1.2, p.kind, CHORALE[0][i]]), { wet: mix.room });
  }));

  canvas.addEventListener("pointerdown", (event) => {
    const p = spotOn(canvas, event);
    held = players.find((o) => Math.abs(spot(o).x - p.x) < 14 && p.y > spot(o).y - 28 && p.y < spot(o).y + 10) || null;
    if (held) { canvas.setPointerCapture(event.pointerId); event.preventDefault(); }
    if (held && !song) SOUND.phrase([[0, 0.8, held.kind, CHORALE[0][players.indexOf(held)]]], values(held));
  });
  canvas.addEventListener("pointermove", (event) => {
    const p = spotOn(canvas, event);
    if (!held) { canvas.style.cursor = players.some((o) => Math.abs(spot(o).x - p.x) < 14 && Math.abs(spot(o).y - 10 - p.y) < 18) ? "grab" : ""; return; }
    held.u = Math.max(0.04, Math.min(0.96, (p.x - 16) / (canvas.width - 32)));
    held.v = Math.max(0, Math.min(1, (p.y + 8 - BACK) / (FRONT - BACK)));
    seat();
  });
  ["pointerup", "pointercancel"].forEach((name) => canvas.addEventListener(name, () => { held = null; }));

  function instrument(p, x, y, t) {
    const bow = song ? Math.round(Math.sin(t * 6 + p.u * 9) * 3) : 0;
    if (p.kind === "violin") { box(x + 2, y - 9, 7, 4, p.color); box(x + 9, y - 8, 4, 1, "#231a35"); box(x + 3 + bow, y - 11, 8, 1, "#fffaf0"); }
    if (p.kind === "flute") box(x + 1, y - 9, 12, 2, p.color);
    if (p.kind === "horn") { box(x + 3, y - 10, 8, 8, p.color); box(x + 5, y - 8, 4, 4, "#231a35"); box(x + 9, y - 5, 5, 4, p.color); }
    if (p.kind === "cello") { box(x - 4, y - 9, 8, 10, p.color); box(x - 1, y - 16, 2, 8, "#5e3a26"); box(x - 7 + bow, y - 4, 12, 1, "#fffaf0"); }
  }

  fitCanvas(canvas, H, seat);
  whileVisible(canvas, (dt, t) => {
    const W = canvas.width;
    box(0, 0, W, H, "#3a2742"); box(0, 0, W, 18, "#5b2f4a"); for (let x = 0; x < W; x += 9) box(x, 0, 3, 18, "#4c2640");
    for (let y = 18; y < H; y++) { const half = W * (0.4 + 0.12 * (y - 18) / (H - 18)); box(W / 2 - half, y, half * 2, 1, (y - 18) % 14 ? "#dcae78" : "#cd9d68"); }
    [...players].sort((a, b) => a.v - b.v).forEach((p) => {
      const { x, y } = spot(p);
      drawNimp(ctx, x, y, p.look, t);
      instrument(p, Math.round(x), Math.round(y), t);
      if (p === held) box(x - 9, y + 1, 18, 1, "#f0a929");
      if (song) for (let k = 0; k < 2; k++) { const up = (t * 0.8 + p.u + k / 2) % 1; ctx.globalAlpha = 1 - up; box(x + 10 + k * 5, y - 20 - up * 12, 2, 2, "#fffaf0"); box(x + 12 + k * 5, y - 25 - up * 12, 1, 6, "#fffaf0"); ctx.globalAlpha = 1; }
    });
  });
})();
