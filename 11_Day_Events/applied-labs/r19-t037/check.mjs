import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import { validateFormValues } from './validation.js'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4177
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

// 1. Direct unit checks on the published validation/normalization pipeline.
{
  const blankResult = validateFormValues({ name: '   ', email: '' })
  assert.equal(blankResult.isValid, false)
  assert.equal(blankResult.errors.name, 'Name is required.')
  assert.equal(blankResult.errors.email, 'Enter a valid email address.')
  assert.equal(blankResult.payload, null)
  testCount += 1

  const validResult = validateFormValues({
    name: '  Grace Hopper  ',
    email: '  GRACE@EXAMPLE.COM  ',
  })
  assert.equal(validResult.isValid, true)
  assert.deepEqual(validResult.payload, {
    name: 'Grace Hopper',
    email: 'grace@example.com',
  })
  testCount += 1
}

// 2. Playwright browser execution of the published example.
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
  await page.getByRole('heading', { name: 'Controlled Form Validation' }).waitFor()

  const nameInput = page.getByLabel('Name')
  const emailInput = page.getByLabel('Email')
  const submitBtn = page.getByRole('button', { name: 'Submit' })

  // Step 1: Blank form blocks submit and displays both inline errors.
  await submitBtn.click()
  assert.equal(await page.getByTestId('name-error').innerText(), 'Name is required.')
  assert.equal(
    await page.getByTestId('email-error').innerText(),
    'Enter a valid email address.'
  )
  assert.equal(
    await page.getByTestId('submission-count').innerText(),
    'Submission count: 0'
  )
  assert.equal(await page.getByTestId('normalized-payload').innerText(), 'null')
  testCount += 1

  // Step 2: Valid name + invalid email clears name error but keeps email error blocking submit.
  await nameInput.fill('  Grace Hopper  ')
  await emailInput.fill('grace-invalid')
  await submitBtn.click()
  assert.equal(await page.getByTestId('name-error').count(), 0)
  assert.equal(
    await page.getByTestId('email-error').innerText(),
    'Enter a valid email address.'
  )
  assert.equal(
    await page.getByTestId('submission-count').innerText(),
    'Submission count: 0'
  )
  testCount += 1

  // Step 3: Correct email in the same session, verify intermediate trace, and submit once.
  await emailInput.fill('  GRACE@EXAMPLE.COM  ')
  assert.equal(await page.getByTestId('email-error').count(), 0)
  assert.equal(
    await page.getByTestId('intermediate-state').innerText(),
    'Intermediate: trimmedName="Grace Hopper", normalizedEmail="grace@example.com"'
  )
  await submitBtn.click()

  assert.equal(
    await page.getByTestId('submission-count').innerText(),
    'Submission count: 1'
  )
  assert.deepEqual(
    JSON.parse(await page.getByTestId('normalized-payload').innerText()),
    {
      name: 'Grace Hopper',
      email: 'grace@example.com',
    }
  )
  testCount += 1

  assert.deepEqual(
    pageErrors,
    [],
    `Expected zero console/page errors, got: ${pageErrors.join('; ')}`
  )
  console.log(`R19-T037 PASS: ${testCount} controlled form validation checks passed.`)
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
