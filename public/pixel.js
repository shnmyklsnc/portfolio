// The pixel people and the drawing helpers every scene shares. A nimp has a head, gloves and shoes, but no limbs.
const NIMPS = {
  shan: { hair: "#2a2030", skin: "#f0c39b", shirt: "#2f3350", shoe: "#3a3346" },
  mint: { hair: "#3f8f7a", skin: "#f4d1ae", shirt: "#e9f4ee", shoe: "#2e5f54" },
  plum: { hair: "#8a4f86", skin: "#e6b48d", shirt: "#f6e6f4", shoe: "#573056" },
  rust: { hair: "#c05c3c", skin: "#f7d9bd", shirt: "#fdeee2", shoe: "#7c3a26" },
  slate: { hair: "#d9d4e6", skin: "#d9a57f", shirt: "#4d5a86", shoe: "#2f3757" },
};

// x is the middle of the nimp and y the floor under it. walk is 0 when it stands, mood is "", "type" or "wave".
function drawNimp(ctx, x, y, look, t, { walk = 0, mood = "", face = 0, back = false } = {}) {
  const c = NIMPS[look];
  const box = (a, b, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(a, b, w, h); };
  x = Math.round(x); y = Math.round(y);
  const step = walk ? Math.sin(walk) : 0;
  const bob = walk ? Math.round(Math.abs(step) * 1.5) : Math.round(Math.sin(t * 2 + x) * 0.6);

  box(x - 6, y - 1, 12, 2, "rgba(30,18,44,.22)");
  box(x - 5, y - 3 - (step > 0.3 ? 2 : 0), 4, 3, c.shoe);
  box(x + 1, y - 3 - (step < -0.3 ? 2 : 0), 4, 3, c.shoe);
  box(x - 4, y - 8 - bob, 8, 5, c.shirt);

  const top = y - 19 - bob;
  box(x - 5, top + 1, 10, 10, c.skin);
  box(x - 4, top, 8, 12, c.skin);
  box(x - 5, top - 1, 10, 4, c.hair);
  box(x - 4, top - 2, 8, 2, c.hair);
  if (back) box(x - 5, top + 1, 10, 9, c.hair);
  else {
    box(face > 0 ? x - 5 : x + 2, top + 2, 3, 3, c.hair);
    const eye = (t + x) % 4 < 0.12 ? 1 : 2;
    box(x - 3 + face, top + 6, 2, eye, "#1b1426");
    box(x + 2 + face, top + 6, 2, eye, "#1b1426");
  }

  const tap = mood === "type" && Math.sin(t * 14 + x) > 0 ? 1 : 0;
  const lift = mood === "wave" ? 9 + Math.round(Math.sin(t * 12) * 1.5) : 0;
  box(x - 9, y - 8 - bob - tap, 3, 3, c.skin);
  box(x + 6, y - 8 - bob - lift - (mood === "type" ? 1 - tap : 0), 3, 3, c.skin);
}

const PIXEL_STILL = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Calls draw(seconds passed, clock) while the canvas is on screen and has a size.
function whileVisible(canvas, scene) {
  let on = false, last = 0;
  const draw = (dt, t) => { if (canvas.fitted !== false) scene(dt, t); };
  setTimeout(() => draw(0, performance.now() / 1000));
  const frame = (now) => {
    if (!on) return;
    draw(Math.min(0.1, (now - last) / 1000), now / 1000);
    last = now;
    requestAnimationFrame(frame);
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === on) return;
    on = entry.isIntersecting;
    last = performance.now();
    if (on) requestAnimationFrame(frame);
  }).observe(canvas);
}

// Keeps a canvas as wide as its box, in whole pixels of 3 (2 on small screens). height is in canvas pixels; null fills the box.
function fitCanvas(canvas, height, after = () => {}) {
  const box = canvas.parentElement;
  let was = "";
  canvas.fitted = false; // a viewer may open the page before giving it any width
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight, now = height ? `${w}` : `${w} ${h}`;
    if (!w || now === was) return;
    was = now;
    canvas.fitted = true;
    canvas.scale = innerWidth >= 760 ? 3 : 2;
    canvas.width = Math.floor(w / canvas.scale);
    canvas.height = height || Math.ceil(h / canvas.scale);
    after(canvas.width, canvas.height);
  };
  fit();
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(box); // a frame later, or the browser reports a loop
}

const brush = (ctx) => (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

const SHAFT = 22; // the elevator's width in every building
function drawTable(box, x, y, w) {
  box(x, y - 13, w, 3, "#a86b42"); box(x, y - 10, w, 5, "#8a5434");
  box(x + 1, y - 5, 3, 5, "#6b3f27"); box(x + w - 4, y - 5, 3, 5, "#6b3f27");
}
function drawScreen(box, x, y, color) { box(x, y, 14, 10, "#3a3346"); box(x + 1, y + 1, 12, 7, color); box(x + 5, y + 10, 4, 2, "#3a3346"); }

// Where the pointer is on a canvas, in canvas pixels.
function spotOn(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) / r.width * canvas.width, y: (event.clientY - r.top) / r.height * canvas.height };
}

// The small icon beside each project, 12 by 12.
const ICONS = {
  pool: ["............", ".kkkk..kkkk.", ".kbbk..kbbk.", ".kbbk..kbbk.", ".kkkk..kkkk.", "...k....k...", "...kkkkkk...", ".....kk.....", "...kkkkkk...", "...kggggk...", "...kggggk...", "...kkkkkk..."],
  grader: ["..kkkkkk....", "..kwwwwkk...", "..kwwwwwk...", "..kwrrwwk...", "..kwwwwwk...", "..kwrrrwk...", "..kwwwwwk.g.", "..kwrrwwkgg.", "..kwwwwwgg..", "..kwwgwggk..", "..kwwwgkkk..", "..kkkkkk...."],
  ticket: ["............", "............", ".kkkkkkkkkk.", ".kyyyyykyyk.", "..kyyyykyk..", "..kyyyykyk..", ".kyyyyykyyk.", ".kyyyyyyyyk.", ".kyyyyykyyk.", ".kkkkkkkkkk.", "............", "............"],
  bird: ["............", "...kkkkkk...", "..kbbbbbbk..", ".kbbccccbbk.", ".kbccyyccbk.", ".kbcyrrycbk.", ".kbcyrrycbk.", ".kbccyyccbk.", ".kbbccccbbk.", "..kbbbbbbk..", "...kkkkkk...", "............"],
  plugin: ["............", "....kkkkkkk.", "....krrrrrk.", "....kkkkkkk.", "....k.....k.", "....k.....k.", "....k.....k.", "..kkk...kkk.", ".krrk..krrk.", ".krrk..krrk.", "..kk....kk..", "............"],
  choir: ["............", "..kk....kk..", ".kwwk..kwwk.", ".kwwk..kwwk.", "..kk....kk..", ".krrk..kbbk.", "krrrrkkbbbbk", "krrrrkkbbbbk", "krrrrkkbbbbk", "kkkkkkkkkkkk", "............", "............"],
  seats: ["............", "....kkkk....", "..kkyyyykk..", ".kyykkkkyyk.", ".kykg..gkyk.", "kyk......kyk", "kykg....gkyk", "kyk..kk..kyk", "kkk.krrk.kkk", "....krrk....", ".....kk.....", "............"],
  reel: ["............", "...kkkkkk...", "..kwwwwwwk..", ".kwwkwwkwwk.", ".kwwwwwwwwk.", ".kwkwkkwkwk.", ".kwkwkkwkwk.", ".kwwwwwwwwk.", ".kwwkwwkwwk.", "..kwwwwwwkkk", "...kkkkkk.kk", "............"],
  school: [".....kk.....", "...kkrrkk...", ".kkrrrrrrkk.", "krrrrrrrrrrk", ".kwwwwwwwwk.", ".kwbbwwbbwk.", ".kwbbwwbbwk.", ".kwwwwwwwwk.", ".kwbbkkbbwk.", ".kwbbkkbbwk.", ".kwwwkkwwwk.", ".kkkkkkkkkk."],
};
const PAINT = { k: "#231a35", w: "#fffaf0", b: "#7cc4e8", g: "#4c9f70", r: "#e2574c", y: "#f0a929", c: "#4fbec8" };
document.querySelectorAll("canvas[data-icon]").forEach((canvas) => {
  canvas.width = canvas.height = 12;
  const box = brush(canvas.getContext("2d"));
  ICONS[canvas.dataset.icon].forEach((row, y) => [...row].forEach((c, x) => PAINT[c] && box(x, y, 1, 1, PAINT[c])));
});

(() => {
  const ctx = document.getElementById("face-pixel").getContext("2d");
  whileVisible(ctx.canvas, (_, t) => {
    ctx.clearRect(0, 0, 24, 24);
    drawNimp(ctx, 11, 23, "shan", t, { mood: "wave" });
  });
})();
