import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import {
  CAT_BREED_PAGES,
  createFixtureCatSource,
  createStaleSafePageLoader,
} from './catPageCoordinator.js'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4176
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

// 1. Unit contract checks on the extracted stale-safe page coordinator.
{
  const source = createFixtureCatSource({
    slowPageTwoDelayMs: 120,
    normalDelayMs: 10,
  })
  const loader = createStaleSafePageLoader((page) => source.fetchPage(page))

  // Page 1 loads Page 1 records.
  const page1 = await loader.loadPage(1)
  assert.equal(page1.state.status, 'success')
  assert.deepEqual(
    page1.state.records.map((r) => r.name),
    CAT_BREED_PAGES[1].map((r) => r.name)
  )
  testCount += 1

  // Page 2 fails on first attempt, then succeeds on retry.
  const failedPage2 = await loader.loadPage(2)
  assert.equal(failedPage2.state.status, 'error')
  assert.equal(failedPage2.state.records.length, 0)
  const retriedPage2 = await loader.retry()
  assert.equal(retriedPage2.state.status, 'success')
  assert.deepEqual(
    retriedPage2.state.records.map((r) => r.name),
    CAT_BREED_PAGES[2].map((r) => r.name)
  )
  testCount += 1

  // Stale race: slow Page 2 launched first, fast Page 3 launched second.
  source.setSlowPageTwo(true)
  const slowReq = loader.loadPage(2)
  const fastReq = loader.loadPage(3)
  const [slowResult, fastResult] = await Promise.all([slowReq, fastReq])
  assert.equal(fastResult.stale, false)
  assert.equal(slowResult.stale, true)
  assert.equal(loader.getState().page, 3)
  assert.equal(loader.getState().staleDiscardedCount, 1)
  assert.deepEqual(
    loader.getState().records.map((r) => r.name),
    CAT_BREED_PAGES[3].map((r) => r.name)
  )
  testCount += 1
}

// 2. Playwright browser E2E checks against the React UI.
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
  await page.getByRole('heading', { name: 'Cat Gallery Failure Recovery' }).waitFor()

  // Initial Page 1 renders Abyssinian & Aegean.
  await page.getByTestId('cat-records').waitFor()
  const page1Names = await page.locator('[data-testid="cat-card"] h2').allInnerTexts()
  assert.deepEqual(page1Names, ['Abyssinian', 'Aegean'])
  testCount += 1

  // Changing to Page 3 replaces (does not append) records.
  await page.getByRole('button', { name: 'Page 3' }).click()
  await page.getByTestId('cat-records').waitFor()
  const page3Names = await page.locator('[data-testid="cat-card"] h2').allInnerTexts()
  assert.deepEqual(page3Names, ['Chartreux', 'Cornish Rex'])
  assert.equal(await page.getByTestId('active-page').innerText(), 'Active page: 3 / 3')
  testCount += 1

  // Page 2 fails on first attempt, then recovers on Retry.
  await page.getByRole('button', { name: 'Page 2' }).click()
  await page.getByTestId('error-panel').waitFor()
  assert.equal(await page.getByTestId('load-status').innerText(), 'Status: error')
  await page.getByRole('button', { name: 'Retry Page 2' }).click()
  await page.getByTestId('cat-records').waitFor()
  const page2Names = await page.locator('[data-testid="cat-card"] h2').allInnerTexts()
  assert.deepEqual(page2Names, ['Bengal', 'Birman'])
  testCount += 1

  // Stale response protection: enable Slow Page 2 (450ms), click Page 2 then immediately Page 3.
  await page.getByLabel('Slow Page 2 Race Fixture (450ms)').check()
  await page.getByRole('button', { name: 'Page 2' }).click()
  await page.getByRole('button', { name: 'Page 3' }).click()
  await page.getByTestId('cat-records').waitFor()
  assert.deepEqual(
    await page.locator('[data-testid="cat-card"] h2').allInnerTexts(),
    ['Chartreux', 'Cornish Rex']
  )

  // Wait longer than 450ms so slow Page 2 settles, then verify Page 3 is still displayed.
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="stale-count"]')?.textContent?.includes('1'),
    null,
    { timeout: 3000 }
  )
  assert.equal(await page.getByTestId('active-page').innerText(), 'Active page: 3 / 3')
  assert.deepEqual(
    await page.locator('[data-testid="cat-card"] h2').allInnerTexts(),
    ['Chartreux', 'Cornish Rex']
  )
  testCount += 1

  assert.deepEqual(
    pageErrors,
    [],
    `Expected zero console/page errors, got: ${pageErrors.join('; ')}`
  )
  console.log(`R19-T036 PASS: ${testCount} pagination, retry, and stale-guard checks passed.`)
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
