import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  mkdir,
  writeFile,
  readFile,
  cp,
  rm,
  symlink,
  mkdtemp,
} from "node:fs/promises";
import os from "node:os";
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
  await page.goto(`${baseUrl}course/`);
  await page.getByRole("heading", { name: "Course home" }).waitFor();
  const image = page.getByRole("img", { name: "Course mark" });
  await image.evaluate((i) => i.decode());
  const asset = await image.evaluate((i) => ({
    path: new URL(i.src).pathname,
    complete: i.complete,
    width: i.naturalWidth,
  }));
  assert.match(asset.path, /^\/course\//);
  assert.equal(asset.complete, true);
  assert.ok(asset.width > 0);
  await page.getByRole("link", { name: "Open item 42" }).click();
  await page.getByRole("heading", { name: "Course item 42" }).waitFor();
  const route = new URL(page.url()).pathname;
  assert.equal(route, "/course/items/42");
  await page.reload();
  const refreshed = await page.locator("h1").textContent();
  assert.equal(refreshed, "Course item 42");
  observations.push({
    input: "Open course home, visit item 42, refresh",
    expected: {
      assetUnder: "/course/",
      route: "/course/items/42",
      refresh: "Course item 42",
    },
    actual: { asset, route, refreshed },
  });
  const assertCourseRoute = async (p) =>
    assert.equal(
      await p.locator("h1").textContent(),
      "Course item 42",
      "route handler must recognize /course/items/42",
    );
  await assertCourseRoute(page);
  const mutantDir = await mkdtemp(join(os.tmpdir(), "r19-t060-mutant-"));
  let mutantServer;
  try {
    for (const file of [
      "index.html",
      "main.jsx",
      "style.css",
      "vite.config.js",
      "course-mark.svg",
    ])
      await cp(join(labDir, file), join(mutantDir, file));
    await symlink(
      join(labDir, "node_modules"),
      join(mutantDir, "node_modules"),
      "dir",
    );
    const source = await readFile(join(mutantDir, "main.jsx"), "utf8"),
      correct = "isCoursePath = path.startsWith(BASE)";
    assert.ok(source.includes(correct));
    await writeFile(
      join(mutantDir, "main.jsx"),
      source.replace(
        correct,
        "isCoursePath = path.startsWith(" / wrong - course / ")",
      ),
    );
    mutantServer = spawn(
      process.execPath,
      [
        resolve(mutantDir, "node_modules/vite/bin/vite.js"),
        "--host",
        "127.0.0.1",
        "--port",
        "4174",
        "--strictPort",
      ],
      { cwd: mutantDir, stdio: "ignore" },
    );
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch("http://127.0.0.1:4174/course/")).ok) {
          ready = true;
          break;
        }
      } catch {}
      await delay(100);
    }
    assert.ok(ready, "mutant server becomes ready");
    const mutantPage = await browser.newPage();
    try {
      await mutantPage.goto("http://127.0.0.1:4174/course/items/42");
      await assert.rejects(
        () => assertCourseRoute(mutantPage),
        /route handler must recognize/,
      );
      observations.push({
        input:
          "Temporary one-line mutant changes the base-path prefix to /wrong-course/",
        expected: "Focused known-route assertion fails against mutant",
        actual: await mutantPage.locator("h1").textContent(),
        mutantRejected: true,
      });
    } finally {
      await mutantPage.close();
    }
  } finally {
    if (mutantServer && mutantServer.exitCode === null) {
      mutantServer.kill("SIGTERM");
      await Promise.race([
        new Promise((r) => mutantServer.once("exit", r)),
        delay(2000),
      ]);
    }
    await rm(mutantDir, { recursive: true, force: true });
  }
  assert.deepEqual(errors, [], `browser errors: ${errors.join("; ")}`);
  const dir = join(root, "work", "R19-T060");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      {
        expected:
          "Serve under /course/, load a local asset and known route, then refresh the detail URL.",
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
  console.log("R19-T060 passed", JSON.stringify(observations));
} finally {
  await browser.close();
  await stop();
}
