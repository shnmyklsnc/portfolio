// Draws public/img/share.png and share-music.png, the pictures shown when someone shares a link.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "..", "public");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, picture] of [["index", "share"], ["music", "share-music"]]) {
  await page.goto(pathToFileURL(join(root, `${name}.html`)).href, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".links, .facts, .control, .panel, .dock { display: none !important } .intro { padding-block: 26px 22px !important }" });
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(root, "img", `${picture}.png`) });
}
await browser.close();
