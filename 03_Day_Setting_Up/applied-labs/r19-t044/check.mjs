import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const port = 4175;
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
  const description = '<script>alert(1)</script>';
  await page.getByLabel('Description').fill(description);
  assert.equal(await page.getByTestId('description').textContent(), description, 'script-like input is rendered as text');
  assert.equal(await page.locator('script').count(), 1, 'user text does not create an executable script element');
  assert.equal(await page.getByRole('img').getAttribute('alt'), 'A blue notebook with a cream paper cover', 'image has useful alternative text');
  assert.equal(await page.getByRole('heading', { name: 'Field Notes' }).count(), 1, 'extracted image responsibility preserves the product-card output');
  assert.equal(await page.getByRole('dialog').count(), 0, 'the input did not execute as a script');
  assert.deepEqual(errors, [], 'browser reports no console or page errors');
  const evidence = { task: 'R19-T044', node: process.version, browser: 'Playwright Chromium', input: description, expected: ['literal text', 'no execution', 'descriptive image alt', 'product title'], actual: 'all assertions passed' };
  const evidencePath = resolve(here, '../../..', 'work/R19-T044/evidence.json');
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log('R19-T044: 5 browser assertions passed.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
