import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  createDeterministicClock,
  createMemoryStorage,
  createToggleFixtureEnv,
} from './fixtures.js'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4175
const url = `http://127.0.0.1:${port}`

async function waitForServer(serverOutputRef) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Server still booting.
    }
    await delay(100)
  }
  throw new Error(
    `Timed out waiting for Vite server on ${url}.\nOutput:\n${serverOutputRef.text}`
  )
}

// 1. Unit-level determinism verification for injected fixtures.
let testCount = 0
{
  const env1 = createToggleFixtureEnv()
  const env2 = createToggleFixtureEnv()
  env1.storage.setItem('toggle:panel-a', 'true')
  env2.storage.setItem('toggle:panel-a', 'true')
  assert.deepEqual(env1.storage.snapshot(), env2.storage.snapshot())
  assert.equal(env1.clock.now(), env2.clock.now())
  assert.equal(env1.clock.now(), env2.clock.now())
  testCount += 1

  const clock = createDeterministicClock(100, 25)
  assert.equal(clock.now(), 100)
  assert.equal(clock.now(), 125)
  const storage = createMemoryStorage({ k: 'v' })
  assert.equal(storage.getItem('k'), 'v')
  assert.equal(storage.getItem('missing'), null)
  testCount += 1
}

async function runIsolatedScenario(browser) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text())
  })

  try {
    await page.goto(url)
    await page
      .getByRole('heading', { name: 'useToggle Deterministic Fixture Lab' })
      .waitFor()

    const panelA = page.getByTestId('panel-a')
    const panelB = page.getByTestId('panel-b')
    const stateA = page.getByTestId('panel-a-state')
    const stateB = page.getByTestId('panel-b-state')

    // Initial state: Panel A OFF, Panel B ON.
    assert.equal(await stateA.innerText(), 'Status: OFF')
    assert.equal(await stateB.innerText(), 'Status: ON')

    // Toggle Panel A -> Panel A ON, Panel B remains ON (unchanged).
    await panelA.getByRole('button', { name: 'Toggle' }).click()
    assert.equal(await stateA.innerText(), 'Status: ON')
    assert.equal(await stateB.innerText(), 'Status: ON')
    assert.equal(
      await page.getByTestId('panel-b-timestamp').innerText(),
      'Last transition tick: 0',
      'Toggling Panel A must not mutate Panel B timestamp'
    )

    // Explicit Set OFF and Set ON on Panel A, leaving Panel B untouched.
    await panelA.getByRole('button', { name: 'Set OFF' }).click()
    assert.equal(await stateA.innerText(), 'Status: OFF')
    await panelA.getByRole('button', { name: 'Set ON' }).click()
    assert.equal(await stateA.innerText(), 'Status: ON')
    assert.equal(await stateB.innerText(), 'Status: ON')

    // Reset Panel A back to its initial false value.
    await panelA.getByRole('button', { name: 'Reset' }).click()
    assert.equal(await stateA.innerText(), 'Status: OFF')

    // Explicit Set OFF then Reset on Panel B (initial true), leaving Panel A OFF.
    await panelB.getByRole('button', { name: 'Set OFF' }).click()
    assert.equal(await stateB.innerText(), 'Status: OFF')
    assert.equal(await stateA.innerText(), 'Status: OFF')
    await panelB.getByRole('button', { name: 'Reset' }).click()
    assert.equal(await stateB.innerText(), 'Status: ON')

    assert.deepEqual(
      pageErrors,
      [],
      `Expected zero console/page errors, got: ${pageErrors.join('; ')}`
    )

    return {
      stateA: await stateA.innerText(),
      stateB: await stateB.innerText(),
      timestampA: await page.getByTestId('panel-a-timestamp').innerText(),
      timestampB: await page.getByTestId('panel-b-timestamp').innerText(),
      snapshot: JSON.parse(
        await page.getByTestId('storage-snapshot').innerText()
      ),
    }
  } finally {
    await context.close()
  }
}

const serverOutputRef = { text: '' }
const server = spawn(
  'npm',
  ['run', 'dev', '--', '--port', String(port), '--strictPort'],
  {
    cwd: labDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  }
)
server.stdout.on('data', (chunk) => {
  serverOutputRef.text += chunk
})
server.stderr.on('data', (chunk) => {
  serverOutputRef.text += chunk
})

let browser
try {
  await waitForServer(serverOutputRef)
  browser = await chromium.launch({ headless: true })

  // 2. Run the full scenario in two separate isolated browser contexts and confirm agreement.
  const run1 = await runIsolatedScenario(browser)
  testCount += 1
  const run2 = await runIsolatedScenario(browser)
  testCount += 1

  assert.deepEqual(
    run1,
    run2,
    'Two isolated runs with injected clock and storage fixtures must agree identically'
  )
  assert.deepEqual(run1.snapshot, {
    'toggle:panel-a': 'false',
    'toggle:panel-b': 'true',
  })
  testCount += 1

  console.log(
    `R19-T035 PASS: ${testCount} deterministic fixture & isolation checks passed.`
  )
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
