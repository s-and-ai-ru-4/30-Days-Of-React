import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const labDirectory = dirname(fileURLToPath(import.meta.url))
const server = spawn('npm', ['run', 'dev', '--', '--port', '4179', '--strictPort'], { cwd: labDirectory, stdio: 'ignore' })
let browser
const errors = []
try {
  let ready = false
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4179')).ok) { ready = true; break } } catch {}
    if (server.exitCode !== null) throw new Error(`Vite exited with ${server.exitCode}`)
    await delay(250)
  }
  assert.ok(ready, 'Vite should start on port 4179')
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('http://127.0.0.1:4179')
  for (const size of ['1', '10', '25']) {
    await page.getByLabel('Fixture').selectOption('success')
    await page.getByLabel('Input size').selectOption(size)
    await page.getByRole('button', { name: 'Load data' }).click()
    await page.getByRole('status').filter({ hasText: `Loaded ${size} items; operations: ${size}` }).waitFor()
    assert.equal(await page.getByRole('listitem').count(), Number(size), `success fixture returns ${size} rows`)
  }
  await page.getByLabel('Fixture').selectOption('error')
  await page.getByRole('button', { name: 'Load data' }).click()
  await page.getByRole('alert').waitFor()
  assert.equal(await page.getByRole('list').count(), 0, 'rejected request shows no stale results')
  await page.getByLabel('Fixture').selectOption('retry')
  await page.getByRole('button', { name: 'Load data' }).click()
  await page.getByRole('alert').waitFor()
  await page.getByRole('button', { name: 'Retry' }).click()
  await page.getByText('Loaded 1 items; operations: 1').waitFor()
  assert.equal(await page.getByRole('listitem').count(), 1, 'retry succeeds with the local fixture')
  assert.deepEqual(errors, [], 'page and console contain no errors')
  console.log('PASS: 200, rejection, retry success; sizes 1/10/25 returned matching rows and operation counts.')
} finally {
  if (browser) await browser.close()
  server.kill('SIGTERM')
}
