// Draws public/img/share.png, the picture shown when someone shares the link.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "..", "public");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(join(root, "index.html")).href, { waitUntil: "networkidle" });
await page.addStyleTag({ content: ".links, .facts, .control { display: none !important } .intro { padding-block: 26px 22px !important }" });
await page.waitForTimeout(5000);
await page.screenshot({ path: join(root, "img", "share.png") });
await browser.close();
