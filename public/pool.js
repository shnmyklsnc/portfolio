// The pool: laptops take tasks from one queue. A laptop that reaches its limit gives its task back, and another goes on
// from the checkpoint. Every event gets a Lamport stamp, one more than the highest its writer has seen.
(() => {
  const canvas = document.getElementById("pool"), ctx = canvas.getContext("2d"), box = brush(ctx);
  const log = document.getElementById("pool-log"), tags = document.getElementById("pool-tags"), more = document.getElementById("pool-add");
  const looks = ["mint", "plum", "rust", "slate"], COLORS = ["#e2574c", "#3b7dd8", "#f0a929", "#4c9f70", "#9a5bb0", "#e07ba0"];
  const TOP = 58, ROW = 48, WORK = 5, REST = 6, MOST = 6;
  let laptops = [], queue = [], events = [], news = [], count = 0, feed = 2, now = 0;

  function write(who, text) {
    who.seen += 1;
    events.push({ stamp: who.seen, name: who.name, text });
    events = events.sort((a, b) => a.stamp - b.stamp || a.name.localeCompare(b.name)).slice(-7);
    laptops.forEach((other) => { if (other !== who) news.push({ to: other, stamp: who.seen, at: now + 0.7 }); });
    log.replaceChildren(...events.map((e) => {
      const row = document.createElement("li"), stamp = document.createElement("b"), name = document.createElement("i");
      stamp.textContent = e.stamp;
      name.textContent = e.name;
      row.append(stamp, name, e.text);
      return row;
    }));
  }

  function join() {
    const i = laptops.length;
    if (i >= MOST) return;
    const who = { name: "ABCDEF"[i], look: looks[i % looks.length], seen: Math.max(0, ...laptops.map((o) => o.seen)), rest: 0, task: null };
    laptops.push(who);
    write(who, "joins the pool");
    more.disabled = laptops.length >= MOST;
  }

  function post() {
    count += 1;
    queue.push({ id: count, done: 0, long: WORK + Math.random() * 6, color: COLORS[count % COLORS.length] });
  }

  function limit(who) {
    if (!who?.task) return;
    write(who, `hits its limit, saves #${who.task.id} at ${Math.round(who.task.done * 100)}%`);
    queue.unshift(who.task);
    who.task = null;
    who.rest = REST;
  }

  const across = () => (canvas.width >= 190 ? 3 : 2);
  function place(i) {
    const gap = canvas.width / across();
    return { x: Math.round(gap * (i % across() + 0.5)), y: TOP + Math.floor(i / across()) * ROW };
  }

  function work(dt) {
    now += dt;
    news = news.filter((n) => { if (n.at > now) return true; n.to.seen = Math.max(n.to.seen, n.stamp); return false; });
    feed -= dt;
    if (feed <= 0) { feed = 2.4; if (queue.length < 4) post(); }
    laptops.forEach((who) => {
      if (who.rest > 0) { who.rest -= dt; return; }
      if (!who.task && queue.length) {
        who.task = queue.shift();
        write(who, who.task.done ? `goes on with #${who.task.id} from its checkpoint` : `takes #${who.task.id}`);
      }
      if (!who.task) return;
      who.task.done += dt / who.task.long;
      if (who.task.done >= 1) { write(who, `merges #${who.task.id}`); who.task = null; }
    });
  }

  whileVisible(canvas, (dt, t) => {
    work(dt);
    const W = canvas.width, tall = TOP + 2 + Math.ceil(laptops.length / across()) * ROW;
    if (canvas.height !== tall) canvas.height = tall;
    box(0, 0, W, tall, "#cbb8e0"); box(0, 26, W, tall, "#e6daf2");
    box(8, 6, W - 16, 14, "#7b4f34"); box(10, 8, W - 20, 10, "#c98f58");
    queue.slice(0, Math.floor((W - 24) / 12)).forEach((task, i) => {
      box(13 + i * 12, 8, 9, 9, "#fffaf0"); box(13 + i * 12, 8, 9, 3, task.color);
      if (task.done) box(13 + i * 12, 15, 9 * task.done, 2, "#4c9f70");
    });
    laptops.forEach((who, i) => {
      const { x, y } = place(i), rest = who.rest > 0;
      if (i < across()) box(x - 1, 20, 2, tall, "#b7a2d3");
      drawNimp(ctx, x, y + 20, who.look, t, { mood: who.task ? "type" : "" });
      box(x - 20, y + 22, 40, 4, "#a86b42"); box(x - 20, y + 26, 40, 7, "#8a5434");
      box(x - 8, y + 11, 16, 11, "#3a3346"); box(x - 7, y + 12, 14, 8, rest ? "#8d889b" : who.task ? who.task.color : "#cfe8f3");
      if (who.task) { box(x - 16, y - 10, 32, 5, "#fffaf0"); box(x - 15, y - 9, 30 * Math.min(1, who.task.done), 3, "#4c9f70"); }
      if (rest) for (let k = 0; k < 3; k++) box(x + 10 + k * 4, y - 2 - k * 4 - Math.round((t * 2 + k) % 2), 3, 1, "#6b5f8a");
    });

    // Names and clocks are real text over the drawing, so they stay sharp
    while (tags.children.length < laptops.length) tags.append(document.createElement("span"));
    laptops.forEach((who, i) => {
      const { x, y } = place(i), tag = tags.children[i], text = `${who.name} clock ${who.seen}`;
      if (tag.textContent !== text) tag.textContent = text;
      tag.style.left = `${x / W * 100}%`;
      tag.style.top = `${(y + 29.5) / tall * 100}%`;
    });
  });

  more.addEventListener("click", join);
  document.getElementById("pool-limit").addEventListener("click", () => limit(laptops.filter((o) => o.task).sort((a, b) => b.task.done - a.task.done)[0]));
  canvas.addEventListener("click", (event) => {
    const p = spotOn(canvas, event);
    limit(laptops.find((_, i) => Math.abs(place(i).x - p.x) < 22 && Math.abs(place(i).y + 12 - p.y) < 24));
  });
  fitCanvas(canvas, TOP + ROW);
  for (let i = 0; i < 3; i++) join();
  for (let i = 0; i < 5; i++) post();
})();
