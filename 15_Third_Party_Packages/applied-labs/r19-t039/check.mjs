import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const port = 4176;
const server = spawn(process.execPath, [resolve(here, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: here, stdio: 'ignore' });
let browser;
const errors = [];
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(`Vite exited with ${server.exitCode}`);
    try { if ((await fetch(`http://127.0.0.1:${port}`)).ok) { ready = true; break; } } catch {}
    await delay(250);
  }
  assert(ready, 'Vite server became ready');
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(`http://127.0.0.1:${port}`);
  const badge = page.locator('[data-tone]');
  assert.equal(await badge.textContent(), 'Active', 'known input is adapted and displayed');
  assert.equal(await badge.getAttribute('data-tone'), 'positive', 'known input receives the package-facing positive tone');
  const measurements = [];
  for (const size of [8, 64, 256]) {
    const input = 'x'.repeat(size);
    const before = Number(await page.getByTestId('render-count').textContent());
    await page.getByLabel('Status value').fill(input);
    assert.equal(await badge.textContent(), input, `${size}-character input is displayed unchanged after trimming`);
    const after = Number(await page.getByTestId('render-count').textContent());
    assert(after > before, 'a changed value produces a React render');
    measurements.push({ inputCharacters: size, renderCount: after });
  }
  await page.getByLabel('Status value').fill('   ');
  assert.equal(await badge.textContent(), 'No value provided', 'empty input receives the adapter fallback');
  assert.equal(await badge.getAttribute('data-tone'), 'neutral', 'fallback maps to the neutral package tone');
  assert.deepEqual(errors, [], 'browser reports no console or page errors');
  const evidence = { task: 'R19-T039', node: process.version, browser: 'Playwright Chromium', boundedMeasurements: measurements, expected: ['Active/positive', '8, 64, 256 chars displayed', 'empty fallback/neutral'], actual: 'all assertions passed', speedThreshold: null };
  const evidencePath = resolve(here, '../../..', 'work/R19-T039/evidence.json');
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log('R19-T039: 7 browser assertions passed; sizes 8/64/256; no timing threshold.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
