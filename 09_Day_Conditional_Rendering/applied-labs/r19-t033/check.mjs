import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4183
const url = `http://127.0.0.1:${port}`
const server = spawn('npm', ['run', 'dev', '--', '--port', String(port), '--strictPort'], { cwd: labDir, stdio: ['ignore', 'pipe', 'pipe'] })
let serverOutput = ''
server.stdout.on('data', (chunk) => { serverOutput += chunk })
server.stderr.on('data', (chunk) => { serverOutput += chunk })
let browser
const browserErrors = []
const expected = {
  loading: { view: 'message', output: 'Loading results.' },
  empty: { view: 'message', output: 'No results.' },
  success: { view: 'result list', output: ['Component reuse', 'Conditional rendering'] },
  error: { view: 'message', output: 'Could not load results.' },
}

try {
  await waitForServer()
  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH })
  const page = await browser.newPage()
  page.on('pageerror', (error) => browserErrors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') browserErrors.push(message.text()) })
  await page.goto(url)
  await page.getByRole('heading', { name: 'Conditional result views' }).waitFor()

  const referenceRows = page.getByRole('table', { name: 'Expected result reference' }).locator('tbody tr')
  assert.equal(await referenceRows.count(), Object.keys(expected).length)
  for (const [index, [state, reference]] of Object.entries(expected).entries()) {
    const row = referenceRows.nth(index)
    assert.equal(await row.locator('td').nth(0).textContent(), state, `${state} reference state`)
    assert.equal(await row.locator('td').nth(1).textContent(), reference.view, `${state} reference type`)
    const expectedText = Array.isArray(reference.output) ? reference.output.join('; ') : reference.output
    assert.equal(await row.locator('td').nth(2).textContent(), expectedText, `${state} reference output`)

    await page.getByLabel('Choose a state').selectOption(state)
    const views = page.locator('[data-view]')
    await page.waitForFunction((value) => document.querySelectorAll('[data-view]').length === 1 && document.querySelector('[data-view]').dataset.view === value, state)
    assert.equal(await views.count(), 1, `${state} must render exactly one state view`)

    if (Array.isArray(reference.output)) {
      const list = views.getByRole('list', { name: 'Results' })
      assert.equal(await list.count(), 1)
      assert.deepEqual(await list.getByRole('listitem').allTextContents(), reference.output)
      assert.equal(await views.locator('p').count(), 0)
    } else {
      assert.equal((await views.innerText()).trim(), reference.output)
      assert.equal(await views.getByRole('list').count(), 0)
    }
  }
  assert.deepEqual(browserErrors, [])
  console.log('PASS: all four explicit states match the independent reference, with exactly one corresponding state view.')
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
