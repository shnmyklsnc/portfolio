// Opens the site in a headless browser: no sideways scroll, every picture loads, and every demo works.
//   npm test                    checks only
//   npm test -- <folder>        also saves pictures there
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "..", "public");
const out = process.argv[2];
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".pdf": "application/pdf" };
const sizes = { phone: [390, 844], tablet: [820, 1180], laptop: [1366, 768], desktop: [1920, 1080] };

const server = createServer(async (req, res) => {
  const asked = req.url.split("?")[0], path = asked === "/" ? "/index.html" : asked;
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { "content-type": types[extname(path)] }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((ready) => server.once("listening", ready));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();

// A stand-in for the database of likes: a stream for every open page, and one more with each PUT
let likes = 41, streams = [], open = true;
const store = createServer(async (req, res) => {
  const cors = { "access-control-allow-origin": "*", "access-control-allow-methods": "PUT", "access-control-allow-headers": "*" };
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  if (req.method === "PUT") {
    let body = "";
    for await (const part of req) body += part;
    if (!open || body !== '{".sv":{"increment":1}}') return res.writeHead(401, cors).end("{}");
    likes += 1;
    streams.forEach((s) => s.write(`event: put\ndata: {"path":"/","data":${likes}}\n\n`));
    return res.writeHead(200, { ...cors, "content-type": "application/json" }).end(`${likes}`);
  }
  res.writeHead(200, { ...cors, "content-type": "text/event-stream" }).write(`event: put\ndata: {"path":"/","data":${likes}}\n\n`);
  streams.push(res);
}).listen(0, "127.0.0.1");
await new Promise((ready) => store.once("listening", ready));
const near = `http://127.0.0.1:${store.address().port}/likes.json`;
const plain = browser.newPage.bind(browser);
browser.newPage = async (options) => {
  const made = await plain(options);
  await made.route("**/dock.js*", async (route) => route.fulfill({ contentType: "text/javascript", body: (await readFile(join(root, "dock.js"), "utf8")).replace(/https:[^"]*likes\.json/, near) }));
  return made;
};

for (const file of ["index", "music"]) for (const colorScheme of ["light", "dark"]) {
  for (const [size, [width, height]] of Object.entries(sizes)) {
    const name = `${file}-${size}`;
    const page = await browser.newPage({ viewport: { width, height }, colorScheme });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(`${url}${file}.html`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager")));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, `${name}: scrolls sideways`);
    assert.deepEqual(errors, []);
    const dead = await page.evaluate(() => [...document.querySelectorAll("a[href^='#'], [aria-controls], [for]")]
      .map((e) => e.getAttribute("href")?.slice(1) || e.getAttribute("aria-controls") || e.getAttribute("for")).filter((id) => !document.getElementById(id)));
    assert.deepEqual(dead, []);
    if (out) await page.waitForTimeout(6000);
    if (out) await page.screenshot({ path: `${out}/${name}-${colorScheme}.png`, fullPage: true });
    await page.close();
  }
}

const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto(url);
await page.fill("#task-text", "Water the plant");
await page.click("#task-form button");
const task = page.locator("#tasks li", { hasText: "Water the plant" });
assert.match(await task.innerText(), /in the queue|on its way/);
await page.waitForFunction(() => [...document.querySelectorAll("#tasks li")].some((li) => li.innerText.includes("Water the plant") && li.className === "merged"), null, { timeout: 90000 });
assert.match(await task.innerText(), /merged/);
if (out) await page.screenshot({ path: `${out}/office.png` });
for (const button of await page.locator(".jobs button").all()) await button.click();

await page.click("#pool-add");
await page.waitForFunction(() => document.querySelectorAll("#pool-tags span").length === 4);
await page.click("#pool-limit");
await page.waitForFunction(() => document.querySelector("#pool-log").innerText.includes("hits its limit"));
await page.waitForFunction(() => document.querySelector("#pool-log").innerText.includes("from its checkpoint"), null, { timeout: 20000 });
const stamps = await page.locator("#pool-log b").allInnerTexts();
assert.deepEqual(stamps.map(Number), stamps.map(Number).sort((a, b) => a - b));

await page.click("#grader-trick");
await page.click("#grader-go");
await page.waitForFunction(() => document.querySelector("#grader-say").textContent.startsWith("Injection caught"), null, { timeout: 15000 });
assert.equal(await page.innerText("#grader-total"), "13 / 15");
await page.click("#grader-go");
assert.match(await page.innerText("#grader-say"), /draft in Google Classroom/);

await page.locator("#campus").scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelector("#campus-year").textContent === "2026", null, { timeout: 20000 });

await page.locator("#gradebook button").nth(3).click();
await page.click("#class-backup");
await page.waitForFunction(() => document.querySelectorAll("#gradebook span")[3].textContent === "17 / 20", null, { timeout: 20000 });

await page.click("#filters [data-kind=status]");
assert.equal(await page.locator("#events li").count(), 3);
await page.click("#filters [data-kind=all]");
assert.equal(await page.locator("#events li").count(), 7);
await page.click("#tab-note");
await page.click("#note-form button");
assert.equal(await page.locator("#queue li").count(), 1);
if (out) await page.screenshot({ path: `${out}/demo.png` });
await page.waitForSelector("#thread .private", { timeout: 8000 });
assert.equal(await page.innerText("#status"), "Pending");
assert.equal(await page.locator("#queue li").count(), 0);
await page.click("#tab-timeline");
assert.equal(await page.locator("#events li").count(), 9);
if (out) await page.screenshot({ path: `${out}/demo-after.png` });


// The music page: the choir, the three plugins and the desk
await page.goto(`${url}music.html`);
await page.click("#sing");
assert.equal(await page.innerText("#sing"), "Stop");
await page.locator("#sections button").nth(1).click();
assert.equal(await page.locator("#sections button").nth(1).getAttribute("aria-pressed"), "false");
for (const button of await page.locator(".jobs button").all()) await button.click();
await page.click("#take");
await page.click("#keep");
assert.match(await page.innerText("#compare-say"), /1 of 2 changes/);
const before = await page.locator("#stage-tags span").first().innerText();
await page.locator("#stage").scrollIntoViewIfNeeded();
const floor = await page.locator("#stage").boundingBox();
await page.mouse.move(floor.x + floor.width * 0.21, floor.y + floor.height * 0.62);
await page.mouse.down();
await page.mouse.move(floor.x + floor.width * 0.6, floor.y + floor.height * 0.5, { steps: 5 });
await page.mouse.up();
assert.notEqual(await page.locator("#stage-tags span").first().innerText(), before);
await page.click("#stage-play");
assert.equal(await page.innerText("#sing"), "Sing", "one loop plays at a time");
await page.click("#stage-play");
await page.click("#magnet");
await page.waitForFunction(() => document.querySelector("#cue-tags span").textContent === "77");
await page.click("#check-in");
await page.waitForFunction(() => document.querySelector("#checked").textContent === "1 checked", null, { timeout: 15000 });

// Every music button is heard, on an iPhone on silent too (its audio session must be "playback")
for (const [file, buttons] of [["music.html", ["#sections button:first-child", "#sing", ".jobs button", "#take", "#keep", "#stage-mixes button", "#stage-play", "#magnet", "#check-in"]], ["", ["#take", "#stage-play", "#magnet"]]]) {
  const music = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await music.addInitScript(() => {
    Object.defineProperty(navigator, "audioSession", { value: { type: "auto" } });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination) { window.ear = this.context.createAnalyser(); ear.fftSize = 32768; connect.call(this, ear); }
      return connect.call(this, to, ...rest);
    };
    window.loudness = () => { const wave = new Float32Array(32768); ear.getFloatTimeDomainData(wave); return Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length); };
  });
  await music.goto(url + file, { waitUntil: "networkidle" });
  for (const name of buttons) for (const button of await music.locator(name).all()) {
    if (!(await button.isVisible())) await music.click({ "#stage-play": "#tab-stage", "#magnet": "#tab-cue" }[name]);
    await button.click();
    await music.waitForTimeout(700);
    const loud = await music.evaluate(() => loudness());
    if (out) console.log(`${file || "index.html"} ${await button.innerText()}: ${loud.toFixed(3)}`);
    assert.ok(loud > 0.01, `${name} is silent`);
    assert.equal(await music.evaluate(() => navigator.audioSession.type), "playback");
    await music.waitForTimeout(1200);
  }
  // Muted, it is silent, and stays so on the next visit
  const say = music.locator(".dock button").last();
  await say.click();
  await music.locator("#magnet").click();
  await music.waitForTimeout(1200);
  assert.ok((await music.evaluate(() => loudness())) < 0.001, "muted, and still heard");
  await music.reload({ waitUntil: "networkidle" });
  assert.equal(await say.getAttribute("aria-pressed"), "false");
  await music.close();
}

// A like shows on every open page at once, counts once for a browser, and is taken back when the database says no
{
  const [one, two] = [await browser.newPage(), await browser.newPage()], number = (page) => page.locator(".dock span");
  for (const page of [one, two]) { await page.goto(url); await page.waitForFunction(() => document.querySelector(".dock span").textContent === "41"); }
  await one.locator(".dock button").first().click();
  for (const page of [one, two]) await page.waitForFunction(() => document.querySelector(".dock span").textContent === "42");
  await one.locator(".dock button").first().click();
  await one.reload();
  await one.waitForFunction(() => document.querySelector(".dock span").textContent === "42");
  assert.equal(await one.locator(".dock button").first().getAttribute("aria-pressed"), "true");
  assert.equal(likes, 42);
  open = false;
  await two.locator(".dock button").first().click();
  await two.waitForFunction(() => document.querySelector(".dock button").getAttribute("aria-pressed") === "false");
  assert.equal(await number(two).innerText(), "42");
  await one.close();
  await two.close();
}

// On a phone the corner stays inside the page's margin, looks the same after a tap, and is away from the demos on the way down
for (const file of ["", "music.html"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  const phone = await context.newPage(), like = phone.locator(".dock button").first();
  await phone.route("**/likes.json", (route) => route.abort());
  await phone.goto(url + file);
  const scroll = (y) => phone.evaluate((y) => { scrollTo({ top: y, behavior: "instant" }); return new Promise((done) => requestAnimationFrame(() => setTimeout(done, 300))); }, y);
  const shown = () => phone.evaluate(() => getComputedStyle(document.querySelector(".dock")).visibility === "visible");
  const before = await like.evaluate((e) => getComputedStyle(e).backgroundColor);
  assert.equal(await phone.evaluate(() => innerWidth - document.querySelector(".dock").getBoundingClientRect().right), 19);
  await like.tap();
  await phone.waitForTimeout(400);
  assert.equal(await like.evaluate((e) => getComputedStyle(e).backgroundColor), before);
  assert.ok(await shown(), "no corner at the top");
  await scroll(1500);
  assert.ok(!(await shown()), "the corner covers the page on the way down");
  await scroll(1300);
  assert.ok(await shown(), "the corner is not back on the way up");
  await scroll(1e6);
  assert.ok(await shown(), "no corner at the end");
  await context.close();
}

// The same plugins behind tabs on the main page
await page.goto(url);
await page.click("#tab-stage");
assert.ok(await page.locator("#stage").isVisible());
await page.waitForFunction(() => document.querySelector("#stage").width > 100);
await page.click("#tab-cue");
assert.ok(!(await page.locator("#stage").isVisible()));

// In a locked frame that starts with no width and then grows, as a phone's viewer opens a page
for (const file of ["index", "music"]) {
  const framed = await browser.newPage({ viewport: { width: 412, height: 800 } }), told = [];
  await framed.addInitScript(() => addEventListener("error", (e) => console.log(`ERROR ${e.message}`)));
  framed.on("console", (m) => { if (m.text().startsWith("ERROR")) told.push(m.text()); });
  await framed.goto(url);
  await framed.setContent(`<body style="margin:0"><iframe id="f" sandbox="allow-scripts" style="border:0;width:0;height:800px" src="${url}${file}.html"></iframe>`, { waitUntil: "networkidle" });
  for (const width of [40, 120, 260, 340, 412, 380, 412]) { await framed.evaluate((w) => { document.getElementById("f").style.width = `${w}px`; }, width); await framed.waitForTimeout(120); }
  const inside = framed.frames()[1];
  for (let y = 0; y < 16; y++) { await inside.evaluate((at) => scrollTo(0, at), y * 700); await framed.waitForTimeout(80); }
  if (file === "index") {
    await inside.fill("#task-text", "Water the plant");
    await inside.click("#task-form button");
    assert.match(await inside.innerText("#tasks"), /Water the plant/);
  }
  assert.deepEqual(told, []);
  await framed.close();
}

await browser.close();
server.close();
store.closeAllConnections();
store.close();
console.log("site ok");
