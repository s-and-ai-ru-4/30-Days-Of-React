import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const port = 4173;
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
  const count = page.getByTestId('count');
  await assert.doesNotReject(async () => assert.equal(await count.textContent(), '0'));
  await page.getByRole('button', { name: 'Increment' }).click();
  assert.equal(await count.textContent(), '1', 'click applies one increment');
  await page.keyboard.press('ArrowUp');
  assert.equal(await count.textContent(), '2', 'documented key applies one increment');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  assert.equal(await count.textContent(), '2', 'irrelevant keys leave the count unchanged');
  await page.getByLabel('Typing boundary').focus();
  await page.keyboard.press('ArrowUp');
  assert.equal(await count.textContent(), '2', 'shortcut is ignored while an editable field has focus');
  assert.deepEqual(errors, [], 'browser reports no console or page errors');
  const evidence = { task: 'R19-T042', node: process.version, browser: 'Playwright Chromium', cases: 5, expected: ['0', '1', '2', '2', '2'], actual: 'all assertions passed' };
  const evidencePath = resolve(here, '../../..', 'work/R19-T042/evidence.json');
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log('R19-T042: 5 browser assertions passed.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
