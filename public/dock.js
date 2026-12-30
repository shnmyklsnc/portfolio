// The two buttons that stay in the corner: a like with its live count, and the sound.
// The count is one number in Firebase's Realtime Database, read as a stream, so every open page sees a new like at once.
(() => {
  const LIKES = "https://shan-seneca-portfolio-default-rtdb.firebaseio.com/likes.json";
  const DRAWN = {
    heart: ["............", "..kkk..kkk..", ".krrrkkrrrk.", "krwrrrrrrrrk", "krrrrrrrrrrk", "krrrrrrrrrrk", ".krrrrrrrrk.", "..krrrrrrk..", "...krrrrk...", "....krrk....", ".....kk.....", "............"],
    loud: ["............", ".....kk.....", "....kkk..k..", "...kkkk...k.", ".kkkkkk.k.k.", ".kkkkkk.k.k.", ".kkkkkk.k.k.", ".kkkkkk.k.k.", "...kkkk...k.", "....kkk..k..", ".....kk.....", "............"],
    quiet: ["............", ".....kk.....", "....kkk.....", "...kkkk.....", ".kkkkkk.....", ".kkkkkk.r.r.", ".kkkkkk..r..", ".kkkkkk.r.r.", "...kkkk.....", "....kkk.....", ".....kk.....", "............"],
  };
  const keep = (name, value) => { try { if (value !== undefined) localStorage.setItem(name, value); return localStorage.getItem(name); } catch { return null; } };
  const button = (label) => {
    const node = document.createElement("button"), icon = node.appendChild(document.createElement("canvas"));
    node.type = "button";
    node.setAttribute("aria-label", label);
    icon.width = icon.height = 12;
    icon.setAttribute("aria-hidden", "true");
    return node;
  };
  // An empty heart has no red in it
  const paint = (node, name, empty) => {
    const canvas = node.querySelector("canvas"), ctx = canvas.getContext("2d"), ink = getComputedStyle(node).color;
    ctx.clearRect(0, 0, 12, 12);
    DRAWN[name].forEach((row, y) => [...row].forEach((c, x) => { const color = { k: ink, r: empty ? "" : "#e2574c", w: empty ? "" : "#fffaf0" }[c]; if (color) { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); } }));
  };

  const dock = document.createElement("div"), like = button("Like this site"), count = like.appendChild(document.createElement("span")), sound = button("Sound");
  dock.className = "dock";
  dock.append(like, sound);
  document.body.append(dock);

  let liked = keep("liked") === "1", total = null, stream = null;
  function show() {
    like.setAttribute("aria-pressed", liked);
    paint(like, "heart", !liked);
    count.textContent = total === null ? "" : total.toLocaleString("en-US");
    sound.setAttribute("aria-pressed", !SOUND.muted());
    paint(sound, SOUND.muted() ? "quiet" : "loud");
  }
  function set(value) {
    if (typeof value !== "number") return;
    const more = total !== null && value > total;
    total = value;
    show();
    if (more && !PIXEL_STILL) like.firstChild.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 260, easing: "steps(4)" });
  }

  // The stream is open only while the page is seen, as the free plan has 100 at a time
  function listen() {
    if (document.hidden) { stream?.close(); stream = null; return; }
    if (stream) return;
    stream = new EventSource(LIKES);
    stream.addEventListener("put", (event) => set(JSON.parse(event.data).data));
  }
  document.addEventListener("visibilitychange", listen);
  listen();

  // One like for each browser. The database adds the one itself, so two at the same moment both count.
  like.addEventListener("click", async () => {
    if (liked) return;
    liked = true;
    show();
    try {
      const answer = await fetch(LIKES, { method: "PUT", body: JSON.stringify({ ".sv": { increment: 1 } }) });
      if (!answer.ok) throw new Error(answer.status);
      keep("liked", "1");
      set(await answer.json());
    } catch { liked = false; show(); }
  });
  sound.addEventListener("click", () => { SOUND.mute(!SOUND.muted()); show(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", show);

  // Away on the way down; the style sheet hides it on small screens only. The end of the page has room for it.
  let last = scrollY;
  addEventListener("scroll", () => {
    const y = Math.max(0, scrollY), end = y + innerHeight > document.documentElement.scrollHeight - 40;
    if (Math.abs(y - last) < 6 && !end) return;
    dock.classList.toggle("away", y > last && y > 40 && !end);
    last = y;
  }, { passive: true });
  show();
})();
