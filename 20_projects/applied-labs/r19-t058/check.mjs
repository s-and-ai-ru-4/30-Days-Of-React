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
  await page.getByRole("button", { name: "Page 2" }).click();
  await page.getByText("Juniper").waitFor();
  assert.equal(await page.getByText("Miso").count(), 0);
  await page.waitForTimeout(550);
  const current = await page.locator('[aria-label="Cats"]').innerText();
  assert.match(current, /Juniper/);
  assert.doesNotMatch(current, /Miso/);
  await page.getByRole("button", { name: "Page 3" }).click();
  const alert = page.getByRole("alert");
  await alert.waitFor();
  const failure = await alert.innerText();
  assert.match(failure, /Could not load page 3/);
  await page.getByRole("button", { name: "Retry page 3" }).click();
  await page.getByText("Clover").waitFor();
  const retry = await page.locator('[aria-label="Cats"]').innerText();
  assert.equal(retry, "Clover");
  observations.push({
    input: "Page 2 overtakes pending page 1; page 3 fails then retries",
    expected: { staleIgnored: true, failureVisible: true, retry: "Clover" },
    actual: { current, failure, retry },
  });
  assert.deepEqual(errors, [], `browser errors: ${errors.join("; ")}`);
  const dir = join(root, "work", "R19-T058");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      {
        expected:
          "Use local fixtures to replace pages, retry a failure, and ignore stale responses.",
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
  console.log("R19-T058 passed", JSON.stringify(observations));
} finally {
  await browser.close();
  await stop();
}
