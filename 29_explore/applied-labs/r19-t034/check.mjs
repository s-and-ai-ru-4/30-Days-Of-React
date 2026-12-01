import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  DEFAULT_ITEMS,
  findNextEnabledId,
  resolveSelectionInvariant,
} from './contract.js'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4174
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

async function assertUiInvariant(page, expectedLabel, expectedId, expectedCount) {
  const outputText = await page.getByTestId('selected-output').innerText()
  const idText = await page.getByTestId('selected-id').innerText()
  const countText = await page.getByTestId('list-count').innerText()
  const statusText = await page.getByTestId('invariant-status').innerText()

  assert.equal(outputText, `Selected: ${expectedLabel}`)
  assert.equal(idText, `Selected ID: ${expectedId ?? 'null'}`)
  assert.equal(countText, `Item count: ${expectedCount}`)
  assert.equal(statusText, 'Invariant: PASS')

  const selectedOptions = await page
    .locator('[role="option"][aria-selected="true"]')
    .count()
  assert.equal(
    selectedOptions,
    expectedId === null ? 0 : 1,
    'At most one enabled option may have aria-selected="true"'
  )
}

// 1. Pure invariant & helper unit checks across a short operation sequence.
let testCount = 0
{
  const initial = resolveSelectionInvariant(DEFAULT_ITEMS, null)
  assert.equal(initial.effectiveId, null)
  assert.equal(initial.resolvedLabel, 'None')
  assert.equal(initial.invariantHolds, true)
  testCount += 1

  const nextFromStart = findNextEnabledId(DEFAULT_ITEMS, null, 1)
  assert.equal(nextFromStart, 'alpha')
  const skippedDisabled = findNextEnabledId(DEFAULT_ITEMS, 'alpha', 1)
  assert.equal(skippedDisabled, 'gamma')
  testCount += 1

  const disabledIgnored = resolveSelectionInvariant(DEFAULT_ITEMS, 'beta')
  assert.equal(disabledIgnored.effectiveId, null)
  assert.equal(disabledIgnored.resolvedLabel, 'None')
  assert.equal(disabledIgnored.invariantHolds, true)
  testCount += 1

  const emptyState = resolveSelectionInvariant([], 'alpha')
  assert.equal(emptyState.effectiveId, null)
  assert.equal(emptyState.resolvedLabel, 'None')
  assert.equal(emptyState.invariantHolds, true)
  testCount += 1
}

// 2. End-to-end Playwright matrix in headless Chromium.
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
  await page
    .getByRole('heading', { name: 'Selectable List Component Contract' })
    .waitFor()

  // Step A: Initial state invariant.
  await assertUiInvariant(page, 'None', null, 3)
  testCount += 1

  // Step B: Keyboard selection (ArrowDown -> Enter selects Alpha; ArrowDown skips disabled Beta -> Space selects Gamma).
  const listbox = page.getByTestId('selectable-list')
  await listbox.focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.equal(
    await page.locator('[data-item-id="alpha"]').getAttribute('aria-selected'),
    'true'
  )
  await assertUiInvariant(page, 'Alpha', 'alpha', 3)
  testCount += 1

  await page.keyboard.press('ArrowDown')
  assert.equal(
    await page.locator('[data-item-id="gamma"]').getAttribute('data-active'),
    'true',
    'ArrowDown must skip disabled Beta and activate Gamma'
  )
  await page.keyboard.press('Space')
  assert.equal(
    await page.locator('[data-item-id="gamma"]').getAttribute('aria-selected'),
    'true'
  )
  await assertUiInvariant(page, 'Gamma', 'gamma', 3)
  testCount += 1

  // Step C: Disabled item click leaves selection invariant intact.
  const betaOption = page.locator('[data-item-id="beta"]')
  assert.equal(await betaOption.getAttribute('aria-disabled'), 'true')
  await betaOption.click({ force: true })
  assert.equal(await betaOption.getAttribute('aria-selected'), 'false')
  await assertUiInvariant(page, 'Gamma', 'gamma', 3)
  testCount += 1

  // Step D: Controlled selection updates (Select Alpha, then Clear).
  await page.getByRole('button', { name: 'Controlled: Select Alpha' }).click()
  assert.equal(
    await page.locator('[data-item-id="alpha"]').getAttribute('aria-selected'),
    'true'
  )
  await assertUiInvariant(page, 'Alpha', 'alpha', 3)
  testCount += 1

  await page.getByRole('button', { name: 'Controlled: Clear' }).click()
  await assertUiInvariant(page, 'None', null, 3)
  testCount += 1

  // Step E: Empty list handling and recovery to sample list.
  await page.getByRole('button', { name: 'Load Empty List' }).click()
  await page.getByTestId('empty-state').waitFor()
  assert.equal(await page.getByTestId('empty-state').innerText(), 'No items available')
  assert.equal(await page.locator('[role="option"]').count(), 0)
  await assertUiInvariant(page, 'None', null, 0)
  testCount += 1

  await page.getByRole('button', { name: 'Restore Sample List' }).click()
  assert.equal(await page.locator('[role="option"]').count(), 3)
  await assertUiInvariant(page, 'None', null, 3)
  testCount += 1

  assert.deepEqual(
    pageErrors,
    [],
    `Expected zero browser console/page errors, got: ${pageErrors.join('; ')}`
  )
  console.log(`R19-T034 PASS: ${testCount} contract & invariant checks passed.`)
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
