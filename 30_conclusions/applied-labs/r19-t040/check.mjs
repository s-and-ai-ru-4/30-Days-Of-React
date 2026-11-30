import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const port = 4177;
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
  const input = page.getByLabel('New task');
  await input.fill('');
  await page.getByRole('button', { name: 'Add task' }).click();
  assert.equal(await page.getByTestId('feedback').textContent(), 'Enter a task before adding it.', 'blank task is rejected with accessible feedback');
  assert.equal(await page.getByTestId('visible-count').textContent(), '0 visible tasks', 'invalid input does not add a task');
  await input.fill('Write tests');
  await page.getByRole('button', { name: 'Add task' }).click();
  await input.fill('Review code');
  await page.getByRole('button', { name: 'Add task' }).click();
  assert.equal(await page.getByTestId('visible-count').textContent(), '2 visible tasks', 'two valid tasks are added');
  await page.getByRole('button', { name: 'Complete Write tests' }).click();
  await page.getByLabel('Show').selectOption('completed');
  const visible = await page.locator('ul[aria-label="Tasks"] li').allTextContents();
  assert.deepEqual(visible.map((text) => text.trim()), ['Write testsCompleted'], 'completed filter shows exactly the completed task');
  assert.equal(await page.getByTestId('visible-count').textContent(), '1 visible task', 'one task remains after filtering');
  assert.deepEqual(errors, [], 'browser reports no console or page errors');

  // One-line mutant: invert the completion predicate. The same focused assertion
  // must reject that mutant while passing against the real implementation.
  const filterPath = resolve(here, 'src/filterTasks.js');
  const originalSource = await readFile(filterPath, 'utf8');
  const correctModule = await import(`${pathToFileURL(filterPath).href}?correct=${Date.now()}`);
  const sample = [{ id: 'done', completed: true }, { id: 'open', completed: false }];
  const focusedAssertion = (module) => assert.deepEqual(module.visibleTasks(sample, 'completed').map((task) => task.id), ['done']);
  focusedAssertion(correctModule);
  const mutantSource = originalSource.replace('task.completed);', '!task.completed);');
  assert.notEqual(mutantSource, originalSource, 'the focused one-line mutant was applied');
  const mutantModule = await import(`data:text/javascript,${encodeURIComponent(mutantSource)}`);
  assert.throws(() => focusedAssertion(mutantModule), assert.AssertionError, 'focused assertion fails on the mutant');

  const evidence = { task: 'R19-T040', node: process.version, browser: 'Playwright Chromium', cases: ['blank rejection', 'two tasks', 'complete one', 'completed filter'], mutant: 'inverted completion predicate rejected by focused assertion', expected: 'exactly Write tests remains', actual: 'all browser and mutation assertions passed' };
  const evidencePath = resolve(here, '../../..', 'work/R19-T040/evidence.json');
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log('R19-T040: browser contract passed; focused test rejects the one-line mutant.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
