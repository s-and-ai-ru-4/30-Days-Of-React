import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const port = 4174;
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
  const total = page.getByTestId('total');
  const original = await page.getByTestId('source-snapshot').textContent();
  assert.equal(await total.textContent(), '15', 'paid amounts 10 and 5 total 15; unpaid 20 is excluded');
  await page.getByRole('button', { name: 'Mark Invoice C paid' }).click();
  assert.equal(await total.textContent(), '35', 'marking the 20 invoice paid updates the derived total');
  await page.getByRole('button', { name: 'Mark Invoice A unpaid' }).click();
  assert.equal(await total.textContent(), '25', 'the total follows the next state change');
  await page.getByRole('button', { name: 'Mark Invoice A paid' }).click();
  assert.equal(await total.textContent(), '35', 'the total returns when the input state is restored');
  assert.equal(await page.getByTestId('source-snapshot').textContent(), original, 'the original prop records are unchanged');
  assert.deepEqual(errors, [], 'browser reports no console or page errors');
  const evidence = { task: 'R19-T043', node: process.version, browser: 'Playwright Chromium', cases: 5, expected: ['15', '35', '25', '35', 'unchanged source'], actual: 'all assertions passed' };
  const evidencePath = resolve(here, '../../..', 'work/R19-T043/evidence.json');
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log('R19-T043: 5 browser assertions passed.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
