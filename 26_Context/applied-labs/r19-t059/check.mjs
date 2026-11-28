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
  const shared = page.getByTestId("Main nested consumer"),
    independent = page.getByTestId("Independent consumer"),
    start = await independent.innerText(),
    counts = [];
  let expectedTheme = "light";
  for (const size of [1, 5, 20]) {
    const before = Number(await shared.getAttribute("data-renders"));
    for (let i = 0; i < size; i++)
      await page.getByRole("button", { name: "Toggle shared theme" }).click();
    const after = Number(await shared.getAttribute("data-renders"));
    for (let i = 0; i < size; i++)
      expectedTheme = expectedTheme === "light" ? "dark" : "light";
    const expected = expectedTheme;
    const actual = await shared.innerText(),
      separate = await independent.innerText();
    assert.match(actual, new RegExp(`: ${expected}$`));
    assert.equal(separate, start);
    assert.equal(after - before, size);
    counts.push({
      toggles: size,
      consumerRenders: after - before,
      shared: actual,
      independent: separate,
    });
  }
  await page.getByRole("button", { name: "Toggle independent theme" }).click();
  assert.match(await independent.innerText(), /: light$/);
  assert.match(await shared.innerText(), /: dark$/);
  observations.push({
    input:
      "Toggle shared context 1, 5, and 20 times, then toggle the isolated provider",
    expected: { batches: [1, 5, 20], isolated: "sepia then light" },
    actual: counts,
  });
  assert.deepEqual(errors, [], `browser errors: ${errors.join("; ")}`);
  const dir = join(root, "work", "R19-T059");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      {
        expected:
          "Toggle a nested consumer while an independently provided subtree keeps its own theme.",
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
  console.log("R19-T059 passed", JSON.stringify(observations));
} finally {
  await browser.close();
  await stop();
}
