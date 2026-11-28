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
  await page.getByRole("link", { name: "View Ada Lovelace" }).click();
  await page.getByRole("heading", { name: "Ada Lovelace" }).waitFor();
  const known = {
    url: new URL(page.url()).pathname,
    heading: await page.locator("h1").textContent(),
  };
  assert.equal(known.url, "/records/ada");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.getByRole("link", { name: "View unknown record" }).click();
  const unknown = await page.locator("h1").textContent();
  assert.equal(unknown, "Not found");
  await page.goBack();
  const back = {
    url: new URL(page.url()).pathname,
    heading: await page.locator("h1").textContent(),
  };
  assert.equal(back.url, "/home");
  assert.equal(back.heading, "Record home");
  observations.push({
    input: "Known, unknown, browser Back",
    expected: {
      known: "Ada Lovelace",
      unknown: "Not found",
      back: "Record home",
    },
    actual: { known, unknown, back },
  });
  assert.deepEqual(errors, [], `browser errors: ${errors.join("; ")}`);
  const dir = join(root, "work", "R19-T057");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      {
        expected:
          "Open a known local detail, an unknown route, and use browser Back.",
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
  console.log("R19-T057 passed", JSON.stringify(observations));
} finally {
  await browser.close();
  await stop();
}
