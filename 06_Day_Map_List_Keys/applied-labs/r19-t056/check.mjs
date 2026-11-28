import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const labDir = dirname(fileURLToPath(import.meta.url)),
  root = resolve(labDir, "../../../.."),
  port = 4173,
  baseUrl = `http://127.0.0.1:${port}/`;
let server,
  log = "";
async function start() {
  const p = spawn(
    process.execPath,
    [
      resolve(labDir, "node_modules/vite/bin/vite.js"),
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
    { cwd: labDir, stdio: ["ignore", "pipe", "pipe"] },
  );
  p.stdout.on("data", (c) => (log += c));
  p.stderr.on("data", (c) => (log += c));
  for (let i = 0; i < 100; i++) {
    if (p.exitCode !== null) throw Error(log);
    try {
      if ((await fetch(baseUrl)).ok) {
        server = p;
        return;
      }
    } catch {}
    await delay(100);
  }
  p.kill();
  throw Error("Vite server timed out " + log);
}
async function stop() {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([
      new Promise((r) => server.once("exit", r)),
      delay(2000),
    ]);
  }
}
const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  }),
  page = await browser.newPage(),
  errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const observations = [];
try {
  await start();
  await page.goto(baseUrl);
  await page.getByRole("textbox", { name: "Name for record b" }).fill("Benoit");
  await page.getByRole("button", { name: "Move record b down" }).click();
  const value = await page
    .getByRole("textbox", { name: "Name for record b" })
    .inputValue();
  const order = (await page.locator("ol li label").allTextContents()).map(
    (t) => t.match(/record ([abc])/)[1],
  );
  assert.equal(value, "Benoit");
  assert.deepEqual(order, ["a", "c", "b"]);
  observations.push({
    input: "Rename b, then move it down",
    expected: { value: "Benoit", order: ["a", "c", "b"] },
    actual: { value, order },
  });
  assert.deepEqual(errors, [], `browser errors: ${errors.join("; ")}`);
  const dir = join(root, "work", "R19-T056");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      {
        expected:
          "Edit a record and move it; its value stays with its stable ID.",
        actual: observations,
        passed: true,
      },
      null,
      2,
    ) + "\n",
  );
  const npm = await new Promise((r) => {
    const p = spawn("npm", ["--version"]);
    let s = "";
    p.stdout.on("data", (c) => (s += c));
    p.on("close", () => r(s.trim()));
  });
  await writeFile(
    join(dir, "tool-versions.txt"),
    `Node.js ${process.version}\nnpm ${npm}\nPlaywright 1.51.1\nChromium ${browser.version()}\n`,
  );
  console.log("R19-T056 passed", JSON.stringify(observations));
} finally {
  await browser.close();
  await stop();
}
