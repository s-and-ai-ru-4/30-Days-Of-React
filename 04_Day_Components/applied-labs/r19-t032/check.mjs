import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4182
const url = `http://127.0.0.1:${port}`
const server = spawn('npm', ['run', 'dev', '--', '--port', String(port), '--strictPort'], { cwd: labDir, stdio: ['ignore', 'pipe', 'pipe'] })
let serverOutput = ''
server.stdout.on('data', (chunk) => { serverOutput += chunk })
server.stderr.on('data', (chunk) => { serverOutput += chunk })
let browser
const browserErrors = []

try {
  await waitForServer()
  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH })
  const page = await browser.newPage()
  page.on('pageerror', (error) => browserErrors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') browserErrors.push(message.text()) })
  await page.goto(url)
  const badges = page.getByTestId('status-badge')
  await page.getByRole('heading', { name: 'Reusable status badge' }).waitFor()
  for (const [index, label] of ['Pending', 'Success', 'Error'].entries()) {
    assert.equal(await badges.nth(index).textContent(), label)
  }

  const preview = badges.nth(3)
  const input = page.getByLabel('Try a status value')
  for (const [value, expected] of [
    ['pending', 'Pending'], ['success', 'Success'], ['error', 'Error'],
    ['', 'Unknown status'], [' pending', 'Unknown status'], ['Pending', 'Unknown status'], ['other', 'Unknown status'],
  ]) {
    await input.fill(value)
    await page.waitForFunction(({ text }) => document.querySelectorAll('[data-testid="status-badge"]')[3]?.textContent === text, { text: expected })
    assert.equal(await preview.textContent(), expected, `status ${JSON.stringify(value)}`)
  }
  assert.deepEqual(browserErrors, [])
  console.log('PASS: exact known statuses render labels and empty/invalid values render the explicit fallback.')
} catch (error) {
  throw new Error(`${error.message}\n\nLocal app output:\n${serverOutput}`, { cause: error })
} finally {
  if (browser) await browser.close()
  server.kill('SIGTERM')
  await Promise.race([new Promise((resolve) => server.once('exit', resolve)), delay(3000)])
  if (server.exitCode === null) server.kill('SIGKILL')
}

async function waitForServer() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Local app exited with code ${server.exitCode}`)
    try { if ((await fetch(url)).ok) return } catch { /* Vite is still starting. */ }
    await delay(250)
  }
  throw new Error(`Local app did not start at ${url}`)
}
