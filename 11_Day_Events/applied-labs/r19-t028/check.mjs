import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const labDir = path.dirname(fileURLToPath(import.meta.url))
const port = 4179
const url = `http://127.0.0.1:${port}`
const server = spawn('npm', ['run', 'dev', '--', '--port', String(port), '--strictPort'], {
  cwd: labDir,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let serverOutput = ''
server.stdout.on('data', (chunk) => { serverOutput += chunk })
server.stderr.on('data', (chunk) => { serverOutput += chunk })

let browser
const pageErrors = []
try {
  await waitForServer()
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text())
  })
  await page.goto(url)
  await page.getByRole('heading', { name: 'Controlled form validation' }).waitFor()

  const name = page.getByLabel('Name')
  const email = page.getByLabel('Email')
  const count = page.getByTestId('submission-count')

  // First demonstrate both invalid fields block submission.
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByRole('alert').filter({ hasText: 'Enter your name.' }).waitFor()
  await page.getByRole('alert').filter({ hasText: 'Enter a valid email address.' }).waitFor()
  assert.equal(await count.textContent(), '0', 'invalid input must not submit a payload')

  // Correct only the name: the email error must still block submission.
  await name.fill('  Ada Lovelace  ')
  await page.getByRole('alert').filter({ hasText: 'Enter your name.' }).waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByRole('alert').filter({ hasText: 'Enter a valid email address.' }).waitFor()
  assert.equal(await count.textContent(), '0', 'invalid email must still block submission')

  // Recovery happens in the same page session; no restart or reload.
  await email.fill('  ADA@EXAMPLE.COM  ')
  await page.getByRole('alert').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByLabel('Normalized payload').waitFor()
  assert.equal((await page.getByLabel('Normalized payload').textContent()).trim(), '{"name":"Ada Lovelace","email":"ada@example.com"}')
  assert.equal(await count.textContent(), '1', 'one normalized payload must be produced')
  assert.deepEqual(pageErrors, [], `browser errors: ${pageErrors.join('; ')}`)
  console.log('PASS: invalid input blocked submission; corrected input recovered in place and produced one normalized payload.')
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
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Vite is still starting.
    }
    await delay(250)
  }
  throw new Error(`Local app did not start at ${url}`)
}
