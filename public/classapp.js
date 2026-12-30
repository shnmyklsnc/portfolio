// The class app: students send their work in parts, the server puts the parts together, and a backup runs on the side.
(() => {
  const canvas = document.getElementById("classroom"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 92, PARTS = 6;
  const book = document.getElementById("gradebook"), backup = document.getElementById("class-backup");
  const students = [["Ana", "mint", 18], ["Ben", "plum", 16], ["Carl", "rust", 19], ["Dee", "slate", 17]]
    .map(([name, look, score]) => ({ name, look, score, sent: 0, got: 0, wait: 0, since: 0, busy: false }));
  let parts = [], saving = 0, starts = [0.5, 4];

  function send(s) {
    if (!s.busy) Object.assign(s, { busy: true, sent: 0, got: 0, wait: 0, since: 0 });
  }

  const cells = students.map((s) => {
    const row = document.createElement("li"), name = document.createElement("b"), state = document.createElement("span"), button = document.createElement("button");
    name.textContent = s.name;
    button.type = "button";
    button.className = "small";
    button.textContent = "Submit";
    button.setAttribute("aria-label", `Submit ${s.name}'s work`);
    button.addEventListener("click", () => send(s));
    row.append(name, state, button);
    book.append(row);
    return { state, button };
  });

  const seat = (i) => ({ x: Math.round(20 + (i % 2) * canvas.width * 0.24), y: i < 2 ? 46 : 86 });
  backup.addEventListener("click", () => { saving ||= 0.01; });
  canvas.addEventListener("click", (event) => {
    const p = spotOn(canvas, event), i = students.findIndex((_, k) => Math.abs(seat(k).x - p.x) < 16 && p.y > seat(k).y - 28 && p.y < seat(k).y + 4);
    if (i >= 0) send(students[i]);
  });

  function work(dt) {
    // Two students send their work by themselves, so the room is never still
    starts = starts.map((s) => s - dt);
    if (starts[0] <= 0) { starts.shift(); send(students[1 - starts.length]); }
    students.forEach((s, i) => {
      s.wait -= dt;
      if (s.busy && s.sent < PARTS && s.wait <= 0) { s.wait = 0.35; s.sent += 1; parts.push({ s, i, go: 0 }); }
      if (s.got === PARTS) s.since += dt;
      const graded = s.since > 1.6;
      if (graded) s.busy = false;
      const text = graded ? `${s.score} / 20` : s.got === PARTS ? "Submitted" : s.sent ? `Part ${s.got} of ${PARTS}` : "Not submitted";
      if (cells[i].state.textContent !== text) cells[i].state.textContent = text;
      cells[i].button.disabled = s.busy;
    });
    parts = parts.filter((p) => { p.go += dt / 1.1; if (p.go < 1) return true; p.s.got += 1; return false; });
    if (saving) saving += dt / 4;
    if (saving >= 1) saving = 0;
    const label = saving ? `Backing up, ${Math.round(saving * 100)}%` : "Run a backup";
    if (backup.textContent !== label) backup.textContent = label;
    backup.disabled = !!saving;
  }

  fitCanvas(canvas, H);
  whileVisible(canvas, (dt, t) => {
    work(dt);
    const W = canvas.width, rack = { x: W - 48, y: 18 };
    box(0, 0, W, H, "#bfe0cd"); box(0, 24, W, H, "#e2c79c");
    for (let y = 24; y < H; y += 12) box(0, y, W, 1, "#d2b486");
    box(12, 4, W * 0.42, 15, "#7b4f34"); box(14, 6, W * 0.42 - 4, 11, "#2f5d50"); box(18, 9, W * 0.2, 1, "#e9f4ee"); box(18, 13, W * 0.12, 1, "#e9f4ee");
    students.forEach((s, i) => {
      const { x, y } = seat(i);
      drawNimp(ctx, x, y - 6, s.look, t, { mood: s.busy && s.sent < PARTS ? "type" : s.since > 0 && s.since < 1.6 ? "wave" : "" });
      box(x - 14, y - 9, 28, 3, "#a86b42"); box(x - 14, y - 6, 28, 6, "#8a5434"); box(x - 6, y - 15, 12, 7, "#d9d4e6");
    });
    box(rack.x, rack.y, 36, 68, "#3a3052"); box(rack.x + 2, rack.y + 2, 32, 64, "#4a3d63");
    students.forEach((s, i) => {
      const y = rack.y + 5 + i * 15;
      box(rack.x + 5, y, 26, 12, "#231a35");
      for (let k = 0; k < s.got; k++) box(rack.x + 6 + k * 4, y + 2, 3, 8, NIMPS[s.look].hair);
      box(rack.x + 5, y + 12, 26 * Math.max(0, Math.min(1, saving * 4 - i)), 2, "#f0a929");
    });
    parts.forEach(({ s, i, go }) => {
      const a = seat(i), x = a.x + (rack.x + 6 - a.x) * go, y = a.y - 14 + (rack.y + 25 + i * 15 - a.y) * go - Math.sin(go * Math.PI) * 10;
      box(x, y, 4, 5, NIMPS[s.look].hair);
    });
  });
})();
