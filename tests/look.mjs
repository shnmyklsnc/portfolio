// Pictures of single parts of the page, for a close look:  node tests/look.mjs <folder> [width] [light|dark]
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const [out, width = "1366", colorScheme = "light"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 }, colorScheme });
page.on("pageerror", (e) => console.log("ERROR", String(e)));
await page.goto(pathToFileURL(join(import.meta.dirname, "..", "public", "index.html")).href, { waitUntil: "networkidle" });
await page.locator(".jobs li").nth(1).scrollIntoViewIfNeeded();
await page.mouse.wheel(0, 300);
await page.waitForTimeout(4500);
await page.screenshot({ path: `${out}/part-experience.png` });
const parts = await page.locator(".project").all();
for (const [i, part] of parts.entries()) {
  await part.scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  await part.screenshot({ path: `${out}/part-project${i + 1}.png` });
}
await browser.close();
