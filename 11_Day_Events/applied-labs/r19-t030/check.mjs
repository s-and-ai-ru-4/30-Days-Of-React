import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import { canSubmit } from './validation.mjs'

const labDirectory = dirname(fileURLToPath(import.meta.url))
const sourcePath = join(labDirectory, 'validation.mjs')
const server = spawn('npm', ['run', 'dev', '--', '--port', '4180', '--strictPort'], { cwd: labDirectory, stdio: 'ignore' })
let browser
let tempDirectory
const errors = []
try {
  // The focused test accepts the valid contract and rejects an empty/invalid pair.
  assert.equal(canSubmit('Alex', 'alex@example.com'), true)
  assert.equal(canSubmit('', 'alex@example.com'), false)
  const original = await readFile(sourcePath, 'utf8')
  const correctCondition = 'return Boolean(name.trim()) && EMAIL.test(email.trim())'
  const mutantCondition = 'return Boolean(name.trim()) || EMAIL.test(email.trim())'
  assert.ok(original.includes(correctCondition), 'the decisive condition is present once')
  assert.equal(original.split(correctCondition).length - 1, 1)
  tempDirectory = await mkdtemp(join(tmpdir(), 'r19-t030-mutant-'))
  const mutantPath = join(tempDirectory, 'validation.mjs')
  await writeFile(mutantPath, original.replace(correctCondition, mutantCondition))
  const focusedTest = `import assert from 'node:assert/strict'; import { pathToFileURL } from 'node:url'; const { canSubmit } = await import(pathToFileURL(process.env.VALIDATOR_PATH)); assert.equal(canSubmit('', 'alex@example.com'), false, 'empty name blocks an otherwise valid email'); assert.equal(canSubmit('Alex', 'alex@example.com'), true);`
  const mutantRun = spawnSync(process.execPath, ['--input-type=module', '-e', focusedTest], { env: { ...process.env, VALIDATOR_PATH: mutantPath }, encoding: 'utf8' })
  assert.notEqual(mutantRun.status, 0, 'the focused assertion must fail against the temporary mutant')
  console.log('PASS: focused validation assertion rejects the temporary && to || mutant.')

  let ready = false
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4180')).ok) { ready = true; break } } catch {}
    if (server.exitCode !== null) throw new Error(`Vite exited with ${server.exitCode}`)
    await delay(250)
  }
  assert.ok(ready, 'Vite should start on port 4180')
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('http://127.0.0.1:4180')
  await page.getByRole('button', { name: 'Submit' }).click()
  assert.equal(await page.getByRole('alert').count(), 2, 'blank fields show both inline errors')
  assert.equal(await page.getByLabel('Submitted payload').count(), 0, 'invalid submission has no payload')
  await page.getByLabel('Name').fill('  Alex  ')
  await page.getByLabel('Email').fill('not-an-email')
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByRole('alert').filter({ hasText: 'valid email' }).waitFor()
  assert.equal(await page.getByLabel('Submitted payload').count(), 0, 'invalid email still blocks submission')
  await page.getByLabel('Email').fill(' ALEX@Example.COM ')
  await page.getByRole('button', { name: 'Submit' }).click()
  await page.getByLabel('Submitted payload').waitFor()
  assert.equal(await page.getByLabel('Submitted payload').textContent(), '{"name":"Alex","email":"alex@example.com"}')
  assert.deepEqual(errors, [], 'page and console contain no errors')
  console.log('PASS: blank and invalid values block; valid recovery submits one normalized payload.')
} finally {
  if (browser) await browser.close()
  server.kill('SIGTERM')
  if (tempDirectory) await rm(tempDirectory, { recursive: true, force: true })
}
