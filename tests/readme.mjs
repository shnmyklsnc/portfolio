// Records the page's scenes as GIFs, and its buttons as pictures, for README pages, which cannot run scripts.
//   node tests/readme.mjs [scene]     into docs/, a light and a dark one of each; needs ffmpeg
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "..");
const docs = join(root, "docs");
const only = process.argv[2];
mkdirSync(docs, { recursive: true });

const SMALL = { width: 446, height: 1000 }, WIDE = { width: 886, height: 1000 };
// Only the title bar and the drawing: the panels under them need a visitor
const BARE = `.window .panel, .control, .say, .app { display: none !important }
  .window { width: auto } .views { grid-template-columns: 1fr 1fr !important } .views .label { padding: 4px 10px 6px }
  .desk { height: 396px !important; grid-template-columns: 1fr !important } .thread { max-height: none !important; overflow: hidden }
  .office .stage { box-shadow: 0 -3px 0 0 var(--frame), 0 3px 0 0 var(--frame), -3px 0 0 0 var(--frame), 3px 0 0 0 var(--frame); margin: 3px }`;

const scenes = {
  office: { view: WIDE, at: ".office .stage", seconds: 14, wait: 4000 },
  pool: { view: SMALL, at: ".window:has(#pool)", seconds: 9, wait: 1500, start: (page) => page.evaluate(() => setTimeout(() => document.getElementById("pool-limit").click(), 4500)) },
  grader: { view: SMALL, at: ".window:has(#grader)", seconds: 8, wait: 500, start: (page) => page.evaluate(() => { document.getElementById("grader-trick").click(); setTimeout(() => document.getElementById("grader-go").click(), 1300); }) },
  ticket: { view: SMALL, at: ".window:has(#thread)", seconds: 8, wait: 200, start: (page) => page.evaluate(() => document.getElementById("note-form").requestSubmit()) },
  birdview: { view: SMALL, at: ".window:has(#camera)", seconds: 8, wait: 1500 },
};

const browser = await chromium.launch();
for (const colorScheme of ["light", "dark"]) {
  for (const [name, scene] of Object.entries(scenes)) {
    if (only && only !== name) continue;
    const page = await browser.newPage({ viewport: scene.view, deviceScaleFactor: 2, colorScheme });
    // The office follows Philippine time; here it is day in light and night in dark
    await page.addInitScript((time) => {
      const real = Date.prototype.toLocaleTimeString;
      Date.prototype.toLocaleTimeString = function (locale, options) { return locale === "en-GB" ? time : real.call(this, locale, options); };
    }, colorScheme === "light" ? "10:10" : "21:40");
    await page.goto(pathToFileURL(join(root, "public", "index.html")).href, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: BARE });
    const part = page.locator(scene.at).first();
    await part.scrollIntoViewIfNeeded();
    await scene.start?.(page);
    await page.waitForTimeout(scene.wait || 0);

    const file = join(docs, `${name}-${colorScheme}`);
    const dir = mkdtempSync(join(tmpdir(), "scene-")), box = await part.boundingBox(), started = Date.now();
    const clip = { x: Math.max(0, box.x - 3), y: Math.max(0, box.y - 3), width: box.width + 6, height: box.height + 6 };
    let count = 0;
    while (Date.now() - started < scene.seconds * 1000) await page.screenshot({ path: join(dir, `${String(count++).padStart(4, "0")}.png`), clip });
    const rate = (count / scene.seconds).toFixed(2);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", rate, "-i", join(dir, "%04d.png"), "-vf",
      "split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", `${file}.gif`]);
    rmSync(dir, { recursive: true });
    console.log(name, colorScheme, `${count} frames`, `${Math.round(statSync(`${file}.gif`).size / 1024)} KB`);
    await page.close();
  }

  if (only) continue;
  const page = await browser.newPage({ viewport: WIDE, deviceScaleFactor: 2, colorScheme });
  await page.goto(pathToFileURL(join(root, "public", "index.html")).href, { waitUntil: "networkidle" });
  await page.setContent(`<style>body { background: none !important; padding: 20px } span, h1, h2 { display: inline-block; margin: 6px !important }</style>
    ${["Portfolio", "LinkedIn", "Email", "Resume"].map((t, i) => `<span class="small${i ? " plain" : ""}" id="b${i}">${t}</span>`).join("")}
    <h1 id="hello" style="font-size: 4rem; padding: 6px 0">Hi, I'm Shan Dela Cruz.</h1>
    <h2 id="projects" style="padding: 6px 0">Projects</h2>`);
  await page.addStyleTag({ url: "https://fonts.googleapis.com/css2?family=Jersey+25&family=Figtree:wght@400;600&display=swap" });
  await page.addStyleTag({ path: join(root, "public", "style.css") });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.evaluate(() => { document.body.style.background = "none"; document.documentElement.style.background = "none"; });
  for (const [id, name] of [["b0", "portfolio"], ["b1", "linkedin"], ["b2", "email"], ["b3", "resume"], ["hello", "hello"], ["projects", "projects"]]) {
    const b = await page.locator(`#${id}`).boundingBox();
    await page.screenshot({ path: join(docs, `button-${name}-${colorScheme}.png`), omitBackground: true, clip: { x: b.x - 4, y: b.y - 4, width: b.width + 8, height: b.height + 8 } });
  }
  await page.close();
}
await browser.close();
