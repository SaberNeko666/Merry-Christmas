import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:5173");
  await page.waitForFunction(
    () => document.querySelector("canvas")?.height === 800,
  );
  await page.waitForTimeout(650);
  await page.screenshot({ path: "output/editor.jpg" });
  await page.click("#pink-romance");
  await page.locator("#words input").first().fill("For You");
  await page.locator("#video input").first().fill("2");
  await page.selectOption("#ratio", "1:1");
  await page.setInputFiles("#pics", "docs/gallery/golden-dream.jpg");
  await page.click("#render");
  await page.waitForFunction(
    () => /✓|failed|Error/.test(document.querySelector("#log").textContent),
    null,
    { timeout: 60000 },
  );
  const result = await page.textContent("#log");
  console.log(result);
  assert.match(result, /✓/);
  assert.equal(
    (await page.request.post("http://127.0.0.1:5173/render")).status(),
    403,
  );
  assert.equal(
    (await page.request.get("http://127.0.0.1:5173/package.json")).status(),
    404,
  );
} finally {
  await browser.close();
}
