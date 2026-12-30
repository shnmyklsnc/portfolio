// The pixel office: a task goes from the board to a desk, through tests and a review, to the shelf.
// The window and the clock show the time in the Philippines.
(() => {
  const canvas = document.getElementById("office");
  const ctx = canvas.getContext("2d");
  const list = document.getElementById("tasks");
  const say = document.getElementById("say");
  const H = 150, WALL = 54, SPEED = 46;
  const COLORS = ["#e2574c", "#3b7dd8", "#f0a929", "#4c9f70", "#9a5bb0", "#e07ba0"];
  const IDEAS = ["Fix the login bug", "Write the docs", "Speed up the search", "Rename the button", "Add a dark mode", "Clean up old files"];
  const WORDS = { queued: "in the queue", taken: "on its way to a desk", code: "being coded", test: "running tests", fix: "fixing a failed test", redo: "fixing what the review found", wait: "waiting for review", review: "in review", merge: "going to main", merged: "merged" };

  let W = 0, scale = 1, desks = [], review, tasks = [], count = 0, ideas = 0, sayUntil = 0, quiet = 0;
  const workers = ["mint", "plum", "rust"].map((look) => ({ look, x: 60, y: 130, state: "idle", timer: 0, walk: 0, face: 0 }));
  const reviewer = { look: "slate", x: 0, y: 0 };
  const shan = { look: "shan", x: 0, y: 0, wave: 0 };

  function layout() {
    const width = canvas.parentElement.clientWidth;
    scale = width >= 720 ? 3 : 2;
    W = Math.floor(width / scale);
    canvas.width = W;
    canvas.height = H;
    const n = W >= 300 ? 3 : 2, from = W >= 230 ? 92 : 36, to = W - (W >= 230 ? 118 : 92);
    desks = Array.from({ length: n }, (_, i) => ({ x: Math.round(from + (to - from) * i / (n - 1)), y: 98 }));
    review = { x: W - 40, y: 108 };
    Object.assign(reviewer, { x: review.x, y: review.y - 7 });
    Object.assign(shan, W >= 230 ? { x: Math.round((desks[n - 2].x + desks[n - 1].x) / 2), y: 72 } : { x: Math.round(W * 0.58), y: 142 });
    workers.forEach((w, i) => {
      w.on = i < n;
      w.home = { x: 24 + i * 20, y: 136 };
      if (w.state === "idle") Object.assign(w, w.home);
      if (!w.on && w.task) { w.task.state = "queued"; w.task = null; w.state = "idle"; }
    });
  }

  function add(text) {
    tasks.unshift({ text, color: COLORS[count++ % COLORS.length], state: "queued", tries: 0 });
    if (tasks.length > 40) tasks.pop();
    drawList();
  }

  function setState(worker, state, timer = 0) {
    worker.state = state;
    worker.timer = timer;
    if (worker.task && WORDS[state]) { worker.task.state = state; drawList(); }
  }

  function drawList() {
    list.replaceChildren(...tasks.slice(0, 4).map((t) => {
      const item = document.createElement("li"), mark = document.createElement("i"), name = document.createElement("b");
      mark.style.background = t.color;
      name.textContent = t.text;
      item.className = t.state;
      item.append(mark, name, ` ${WORDS[t.state]}`);
      return item;
    }));
  }

  // Moves a worker toward a spot; true once it is there.
  function go(w, to, dt) {
    const dx = to.x - w.x, dy = to.y - w.y, far = Math.hypot(dx, dy);
    if (far < 1.5 || PIXEL_STILL) { w.x = to.x; w.y = to.y; w.walk = 0; return true; }
    const step = Math.min(far, SPEED * dt);
    w.x += dx / far * step;
    w.y += dy / far * step;
    w.walk += dt * 11;
    w.face = Math.abs(dx) > 4 ? Math.sign(dx) : 0;
    return false;
  }

  function step(w, i, dt) {
    w.timer -= dt;
    const seat = { x: desks[i].x, y: desks[i].y - 7 };
    const board = { x: 28, y: 68 }, shelf = { x: W - 30, y: 68 }, line = { x: review.x - 26, y: review.y + 14 };
    if (w.state === "idle") {
      const next = tasks.findLast((t) => t.state === "queued");
      if (next) { w.task = next; setState(w, "taken"); w.at = "board"; } else go(w, w.home, dt);
    } else if (w.state === "taken") {
      if (w.at === "board") { if (go(w, board, dt)) w.at = "desk"; }
      else if (go(w, seat, dt)) setState(w, "code", 3.4);
    } else if (w.state === "code" || w.state === "fix" || w.state === "redo") {
      if (go(w, seat, dt) && w.timer <= 0) setState(w, "test", 2);
    } else if (w.state === "test" && w.timer <= 0) {
      if (w.task.tries++ === 0 && Math.random() < 0.35) setState(w, "fix", 1.8);
      else setState(w, "wait");
    } else if (w.state === "wait") {
      if (go(w, line, dt) && !workers.some((o) => o.state === "review")) setState(w, "review", 2.4);
    } else if (w.state === "review" && w.timer <= 0) {
      if (w.task.tries++ === 1 && Math.random() < 0.25) setState(w, "redo", 3);
      else setState(w, "merge");
    } else if (w.state === "merge" && go(w, shelf, dt)) {
      setState(w, "merged");
      w.task = null;
      w.state = "idle";
    }
  }

  // Drawing
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const manila = () => {
    const [h, m] = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Manila" }).split(":").map(Number);
    return h + m / 60;
  };

  function room(hour) {
    const night = hour < 5.5 || hour >= 18.5, dusk = !night && (hour < 6.5 || hour >= 17.3);
    box(0, 0, W, WALL, night ? "#3d5a72" : "#7fb5b0");
    box(0, WALL - 4, W, 4, night ? "#2b4055" : "#5c918d");
    box(0, WALL, W, H - WALL, night ? "#8f6a58" : "#dcae78");
    for (let y = WALL, r = 0; y < H; y += 12, r++) {
      box(0, y, W, 1, night ? "#7d5b4c" : "#cd9d68");
      for (let x = (r % 2) * 30 + 14; x < W; x += 60) box(x, y, 1, 12, night ? "#7d5b4c" : "#cd9d68");
    }
    // Window, with the sky of the hour
    const wx = Math.round(W * 0.5) - 27;
    box(wx - 2, 8, 58, 34, "#f7efe2");
    box(wx, 10, 54, 30, night ? "#1d2447" : dusk ? "#f2a57b" : "#bfe6f5");
    if (night) [[6, 5], [17, 12], [30, 4], [44, 9], [38, 17], [11, 19]].forEach(([a, b]) => box(wx + a, 10 + b, 1, 1, "#fff6d8"));
    box(wx + 38, dusk ? 26 : 14, 7, 7, night ? "#f3ecd2" : "#ffd35c");
    box(wx, 34, 54, 6, night ? "#24443f" : "#6fae6a");
    box(wx + 9, 24, 2, 10, "#7b5a3e");
    box(wx + 5, 21, 10, 4, night ? "#2d5a4c" : "#4f9457");
    box(wx + 3, 24, 4, 3, night ? "#2d5a4c" : "#4f9457");
    box(wx + 13, 24, 4, 3, night ? "#2d5a4c" : "#4f9457");
    box(wx + 26, 10, 2, 30, "#f7efe2");
    // Clock
    const cx = wx + (W >= 230 ? 72 : 63), hand = (turn, long, color) => {
      const a = turn * Math.PI * 2 - Math.PI / 2;
      for (let k = 0; k <= long; k++) box(cx + Math.cos(a) * k, 20 + Math.sin(a) * k, 1, 1, color);
    };
    if (W >= 230) {
      box(cx - 6, 15, 13, 11, "#2a2030"); box(cx - 5, 14, 11, 13, "#2a2030"); box(cx - 5, 15, 11, 11, "#fffaf0");
      hand((hour % 12) / 12, 3, "#2a2030");
      hand(hour % 1, 4, "#e2574c");
    }
    // Board of queued cards
    box(6, 8, 46, 34, "#7b4f34"); box(8, 10, 42, 30, "#c98f58");
    tasks.filter((t) => t.state === "queued" || (t.state === "taken" && workers.some((w) => w.task === t && w.at === "board"))).slice(0, 8)
      .forEach((t, i) => { const x = 11 + (i % 4) * 10, y = 13 + (i >> 2) * 13; box(x, y, 8, 10, "#fffaf0"); box(x, y, 8, 3, t.color); });
    // Shelf of merged cards
    box(W - 52, 6, 46, 36, "#7b4f34");
    [8, 25].forEach((y) => box(W - 50, y, 42, 15, "#4e3040"));
    tasks.filter((t) => t.state === "merged").slice(0, 14).forEach((t, i) => box(W - 48 + (i % 7) * 6, (i < 7 ? 28 : 11), 4, 12, t.color));
    // Rug and plant
    box(8, 124, Math.min(72, W * 0.35), 18, night ? "#5b3f63" : "#a56f9b");
    box(10, 126, Math.min(68, W * 0.35 - 4), 14, night ? "#6b4a73" : "#b680ab");
    box(W - 15, 132, 9, 9, "#c05c3c");
    [[-3, 122, 4, 10], [2, 118, 4, 14], [7, 123, 4, 9]].forEach(([a, y, w, h]) => box(W - 15 + a, y, w, h, night ? "#2d5a4c" : "#4f9457"));
    return night;
  }

  function desk(d, on, glow) {
    box(d.x - 17, d.y - 9, 34, 4, "#a86b42"); box(d.x - 17, d.y - 5, 34, 7, "#8a5434");
    box(d.x - 16, d.y + 2, 3, 5, "#6b3f27"); box(d.x + 13, d.y + 2, 3, 5, "#6b3f27");
    box(d.x - 6, d.y - 14, 12, 8, "#d9d4e6"); box(d.x - 1, d.y - 11, 2, 2, on ? "#7fe0d0" : "#a49dba");
    if (on && glow) { ctx.globalAlpha = 0.2; box(d.x - 14, d.y - 30, 28, 20, "#bff3ff"); ctx.globalAlpha = 1; }
  }

  function badge(w) {
    const x = Math.round(w.x), y = Math.round(w.y) - 32, part = (long) => Math.max(0, Math.min(1, 1 - w.timer / long));
    if (!["code", "test", "fix", "redo", "review"].includes(w.state) || w.walk) return;
    const long = { code: 3.4, test: 2, fix: 1.8, redo: 3, review: 2.4 }[w.state];
    const color = { code: "#3b7dd8", test: "#f0a929", fix: "#e2574c", redo: "#e2574c", review: "#9a5bb0" }[w.state];
    box(x - 10, y, 20, 5, "#fffaf0"); box(x - 9, y + 1, 18, 3, "#d9d4e6"); box(x - 9, y + 1, Math.round(18 * part(long)), 3, color);
  }

  whileVisible(canvas, (dt, t) => {
    const crew = workers.filter((w) => w.on);
    crew.forEach((w, i) => step(w, i, dt));
    quiet = crew.some((w) => w.task) ? 0 : quiet + dt;
    if (quiet > 5) { quiet = 0; add(IDEAS[(ideas++ + 2) % IDEAS.length]); }
    const night = room(manila());
    const reviewing = crew.find((w) => w.state === "review");
    const sitting = (w) => ["code", "test", "fix", "redo"].includes(w.state) && !w.walk;
    const things = [
      { y: shan.y, draw: () => { drawNimp(ctx, shan.x, shan.y, "shan", t, { mood: t < shan.wave ? "wave" : "" }); box(shan.x - 11, shan.y - 9, 4, 4, "#fffaf0"); } },
      { y: reviewer.y, draw: () => drawNimp(ctx, reviewer.x, reviewer.y, "slate", t, { mood: reviewing ? "type" : "" }) },
      { y: review.y, draw: () => { desk(review, !!reviewing, night); if (reviewing) { box(review.x - 14, review.y - 13, 6, 5, "#fffaf0"); box(review.x - 14, review.y - 13, 6, 2, reviewing.task.color); } } },
      ...desks.map((d, i) => ({ y: d.y, draw: () => desk(d, sitting(crew[i]), night) })),
      ...crew.map((w) => ({ y: w.y, draw: () => {
        drawNimp(ctx, w.x, w.y, w.look, t, { walk: w.walk, face: w.walk ? w.face : 0, mood: sitting(w) ? "type" : "" });
        const carries = w.task && !sitting(w) && w.state !== "review" && !(w.state === "taken" && w.at === "board");
        if (carries) { box(w.x - 4, w.y - 27, 8, 6, "#fffaf0"); box(w.x - 4, w.y - 27, 8, 2, w.task.color); }
      } })),
    ];
    things.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());
    crew.forEach(badge);
    if (night) { ctx.fillStyle = "rgba(28,20,58,.22)"; ctx.fillRect(0, 0, W, H); }
    if (!say.hidden && t > sayUntil) say.hidden = true;
  });

  canvas.addEventListener("click", (event) => {
    const r = canvas.getBoundingClientRect(), x = (event.clientX - r.left) / r.width * W, y = (event.clientY - r.top) / r.height * H;
    const near = (n) => Math.abs(n.x - x) < 11 && y > n.y - 24 && y < n.y + 4;
    const busy = workers.find((w) => w.on && near(w));
    const text = near(shan) ? "Kumusta! I'm Shan." : near(reviewer) ? "I review every task before it merges." : busy ? (busy.task ? `${busy.task.text}: ${WORDS[busy.state]}.` : "Nothing in the queue. Coffee?") : "";
    if (!text) return;
    const who = near(shan) ? shan : near(reviewer) ? reviewer : busy, now = performance.now() / 1000;
    if (who === shan) shan.wave = now + 2;
    say.textContent = text;
    say.hidden = false;
    sayUntil = now + 2.6;
    const half = say.offsetWidth / 2, left = who.x / W * r.width;
    say.style.left = `${Math.max(half + 6, Math.min(r.width - half - 6, left))}px`;
    say.style.top = `${(who.y - 28) / H * r.height}px`;
  });

  // The button, which Enter presses too: a locked preview refuses to submit a form
  document.querySelector("#task-form button").addEventListener("click", (event) => {
    event.preventDefault();
    const input = document.getElementById("task-text"), text = input.value.trim();
    if (!text) return;
    add(text);
    input.value = IDEAS[(ideas++ + 2) % IDEAS.length];
  });

  const clock = document.getElementById("clock");
  const tick = () => { clock.textContent = new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }); };
  tick();
  setInterval(tick, 10000);

  add(IDEAS[0]);
  add(IDEAS[1]);
  layout();
  let known = canvas.parentElement.clientWidth;
  new ResizeObserver(() => requestAnimationFrame(() => {
    if (canvas.parentElement.clientWidth === known) return;
    known = canvas.parentElement.clientWidth;
    layout();
  })).observe(canvas.parentElement);
})();
