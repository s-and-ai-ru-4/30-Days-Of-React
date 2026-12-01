import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import { parseExplicitToggleInput } from './toggleContract.js'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4178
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

let testCount = 0

// 1. Unit checks for empty/invalid rejection and valid recovery parsing.
{
  const emptyResult = parseExplicitToggleInput('   ')
  assert.equal(emptyResult.ok, false)
  assert.equal(emptyResult.error, 'Empty command: enter "true" or "false".')
  testCount += 1

  const invalidResult = parseExplicitToggleInput('maybe')
  assert.equal(invalidResult.ok, false)
  assert.equal(
    invalidResult.error,
    'Invalid toggle value "maybe": expected "true" or "false".'
  )
  testCount += 1

  const validTrue = parseExplicitToggleInput(' TRUE ')
  assert.deepEqual(validTrue, { ok: true, value: true, error: null })
  const validFalse = parseExplicitToggleInput('false')
  assert.deepEqual(validFalse, { ok: true, value: false, error: null })
  testCount += 1
}

// 2. Playwright browser E2E checks for panel isolation, failure state, and in-session recovery.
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
const pageErrors = []

try {
  await waitForServer(serverOutputRef)
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text())
  })

  await page.goto(url)
  await page.getByRole('heading', { name: 'useToggle Failure & Recovery Lab' }).waitFor()

  const panelA = page.getByTestId('panel-a')
  const panelB = page.getByTestId('panel-b')
  const stateA = page.getByTestId('panel-a-state')
  const stateB = page.getByTestId('panel-b-state')

  // Initial state: Panel A OFF, Panel B ON.
  assert.equal(await stateA.innerText(), 'Status: OFF')
  assert.equal(await stateB.innerText(), 'Status: ON')
  testCount += 1

  // Step A: Empty explicit input demonstrates error state without corrupting Panel A or Panel B.
  await panelA.getByRole('button', { name: 'Apply' }).click()
  assert.equal(
    await page.getByTestId('panel-a-error').innerText(),
    'Empty command: enter "true" or "false".'
  )
  assert.equal(await stateA.innerText(), 'Status: OFF')
  assert.equal(await stateB.innerText(), 'Status: ON')
  testCount += 1

  // Step B: Invalid explicit input "maybe" updates error without restarting or mutating Panel B.
  await panelA.getByLabel('Explicit value:').fill('maybe')
  await panelA.getByRole('button', { name: 'Apply' }).click()
  assert.equal(
    await page.getByTestId('panel-a-error').innerText(),
    'Invalid toggle value "maybe": expected "true" or "false".'
  )
  assert.equal(await stateA.innerText(), 'Status: OFF')
  assert.equal(await stateB.innerText(), 'Status: ON')
  testCount += 1

  // Step C: Valid recovery input "true" in the same session clears error and updates Panel A only.
  await panelA.getByLabel('Explicit value:').fill('true')
  await panelA.getByRole('button', { name: 'Apply' }).click()
  assert.equal(await page.getByTestId('panel-a-error').count(), 0)
  assert.equal(await stateA.innerText(), 'Status: ON')
  assert.equal(await stateB.innerText(), 'Status: ON')
  testCount += 1

  // Step D: Toggling Panel A leaves Panel B unchanged; explicit Set/Reset work on both panels.
  await panelA.getByRole('button', { name: 'Toggle' }).click()
  assert.equal(await stateA.innerText(), 'Status: OFF')
  assert.equal(await stateB.innerText(), 'Status: ON')

  await panelA.getByRole('button', { name: 'Set ON' }).click()
  assert.equal(await stateA.innerText(), 'Status: ON')
  await panelA.getByRole('button', { name: 'Reset' }).click()
  assert.equal(await stateA.innerText(), 'Status: OFF')

  await panelB.getByRole('button', { name: 'Set OFF' }).click()
  assert.equal(await stateB.innerText(), 'Status: OFF')
  assert.equal(await stateA.innerText(), 'Status: OFF')
  await panelB.getByRole('button', { name: 'Reset' }).click()
  assert.equal(await stateB.innerText(), 'Status: ON')
  testCount += 1

  assert.deepEqual(
    pageErrors,
    [],
    `Expected zero console/page errors, got: ${pageErrors.join('; ')}`
  )
  console.log(
    `R19-T038 PASS: ${testCount} failure-and-recovery and isolation checks passed.`
  )
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
