// Playwright check for applied lab R19-T045 (Day 14, Remote-data state).
// Run from the repository root:  node 14_Day_Component_Life_Cycles/applied-labs/r19-t045/check.mjs
// Add --serve to keep the lab running on localhost for manual inspection.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T045'
const COMMAND = 'node 14_Day_Component_Life_Cycles/applied-labs/r19-t045/check.mjs'
const labDir = path.dirname(fileURLToPath(import.meta.url))
const workDir = path.resolve(labDir, '../../../work', TASK)

// ---------------------------------------------------------------- harness

async function bundle() {
  const result = await build({
    entryPoints: [path.join(labDir, 'example.jsx')],
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"development"' },
    logLevel: 'silent',
  })
  return result.outputFiles[0].text
}

function startServer(js) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>${TASK}</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`
  const server = http.createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(html)
    } else if (req.url === '/app.js') {
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
      res.end(js)
    } else {
      res.writeHead(404)
      res.end()
    }
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)))
}

async function packageVersion(name) {
  const file = path.join(labDir, 'node_modules', name, 'package.json')
  return JSON.parse(await readFile(file, 'utf8')).version
}

const tests = []
function test(name, details, fn) {
  tests.push({ name, ...details, fn })
}

const stripAnsi = (text) => String(text).replace(/\x1b\[[0-9;]*m/g, '')

async function main() {
  const server = await startServer(await bundle())
  const url = `http://127.0.0.1:${server.address().port}/`
  if (process.argv.includes('--serve')) {
    console.log(`${TASK} lab running at ${url} (Ctrl-C to stop)`)
    return
  }

  const browser = await chromium.launch()
  const results = []
  try {
    for (const t of tests) {
      const contexts = []
      const problems = []
      // Every session is a fresh browser context: no shared storage, cache or globals.
      const session = async (lab = {}) => {
        const context = await browser.newContext()
        contexts.push(context)
        const page = await context.newPage()
        page.on('console', (msg) => {
          if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`console.${msg.type()}: ${msg.text()}`)
        })
        page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
        await page.addInitScript((value) => {
          window.__LAB__ = value
        }, lab)
        await page.goto(url)
        return page
      }

      let actual
      let error
      try {
        actual = await t.fn({ session })
        expect(problems, 'console and page errors').toEqual([])
      } catch (err) {
        error = stripAnsi(err.message)
      } finally {
        for (const context of contexts) await context.close()
      }
      results.push({ name: t.name, input: t.input, expected: t.expected, actual, status: error ? 'fail' : 'pass', error })
      console.log(`${error ? 'FAIL' : 'pass'}  ${t.name}${error ? `\n      ${error.split('\n').join('\n      ')}` : ''}`)
    }

    const versions = {
      node: process.version,
      react: await packageVersion('react'),
      'react-dom': await packageVersion('react-dom'),
      esbuild: await packageVersion('esbuild'),
      '@playwright/test': await packageVersion('@playwright/test'),
      chromium: browser.version(),
    }
    await writeEvidence(results, versions)
  } finally {
    await browser.close()
    server.close()
  }

  const failed = results.filter((r) => r.status === 'fail').length
  console.log(`\n${results.length - failed}/${results.length} passed. Evidence: work/${TASK}/`)
  if (results.length === 0 || failed > 0) process.exitCode = 1
}

async function writeEvidence(results, versions) {
  await mkdir(workDir, { recursive: true })
  const report = { task: TASK, command: COMMAND, ranAt: new Date().toISOString(), versions, results }
  await writeFile(path.join(workDir, 'results.json'), JSON.stringify(report, null, 2) + '\n')
  const cell = (value) => '`' + JSON.stringify(value ?? null).replace(/\|/g, '\\|') + '`'
  const lines = [
    `# ${TASK} check results`,
    '',
    `Command: \`${COMMAND}\`  `,
    `Ran at: ${report.ranAt}`,
    '',
    '## Tool versions',
    '',
    ...Object.entries(versions).map(([name, version]) => `- ${name}: ${version}`),
    '',
    '## Results',
    '',
    '| Test | Input | Expected | Actual | Status |',
    '| --- | --- | --- | --- | --- |',
    ...results.map((r) => `| ${r.name} | ${cell(r.input)} | ${cell(r.expected)} | ${cell(r.actual)} | ${r.status} |`),
    '',
  ]
  const failures = results.filter((r) => r.error)
  if (failures.length) {
    lines.push('## Failures', '')
    for (const r of failures) lines.push(`### ${r.name}`, '', '```', r.error, '```', '')
  }
  await writeFile(path.join(workDir, 'results.md'), lines.join('\n'))
}

// ---------------------------------------------------------------- lab tests

test(
  'contract: 200 success fixture loads data without live network',
  { input: { scenario: 'success' }, expected: { status: 'success', breedsCount: 3, firstBreed: 'Abyssinian' } },
  async ({ session }) => {
    const page = await session({ scenario: 'success' })
    const content = page.getByTestId('content')
    await expect(content).toBeVisible()
    const breeds = page.getByRole('list', { name: 'Breeds' }).getByRole('listitem')
    await expect(breeds).toHaveCount(3)
    await expect(breeds.first()).toContainText('Abyssinian')
    await expect(page.getByTestId('attempt-count')).toHaveText('Attempts: 1')
    return { status: 'success', breedsCount: await breeds.count(), firstBreed: 'Abyssinian' }
  },
)

test(
  'contract: rejected request transitions to error state and shows Retry button',
  { input: { scenario: 'failure' }, expected: { errorVisible: true, retryVisible: true, contentVisible: false } },
  async ({ session }) => {
    const page = await session({ scenario: 'failure' })
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(page.getByTestId('error-message')).toContainText('Network error: server unreachable (500)')
    const retryBtn = page.getByRole('button', { name: 'Retry' })
    await expect(retryBtn).toBeVisible()
    await expect(page.getByTestId('content')).toHaveCount(0)
    return { errorVisible: true, retryVisible: true, contentVisible: false }
  },
)

test(
  'contract: retry action recovers successfully from initial failure',
  { input: { scenario: 'retry-success', steps: ['load (fails)', 'click Retry (succeeds)'] }, expected: { attempts: 2, breedsCount: 3 } },
  async ({ session }) => {
    const page = await session({ scenario: 'retry-success' })
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(page.getByTestId('attempt-count')).toHaveText('Attempts: 1')

    const retryBtn = page.getByRole('button', { name: 'Retry' })
    await retryBtn.click()

    const content = page.getByTestId('content')
    await expect(content).toBeVisible()
    const breeds = page.getByRole('list', { name: 'Breeds' }).getByRole('listitem')
    await expect(breeds).toHaveCount(3)
    await expect(page.getByTestId('attempt-count')).toHaveText('Attempts: 2')
    await expect(page.getByRole('alert')).toHaveCount(0)

    return { attempts: 2, breedsCount: await breeds.count() }
  },
)

test(
  'contribution focus: deterministic agreement across two isolated runs',
  { input: { scenario: 'retry-success', runs: 2 }, expected: 'identical outcomes in isolated contexts' },
  async ({ session }) => {
    // Run 1 in fresh browser context A
    const page1 = await session({ scenario: 'retry-success' })
    await page1.getByRole('button', { name: 'Retry' }).click()
    await expect(page1.getByTestId('content')).toBeVisible()
    const result1 = {
      attempts: await page1.getByTestId('attempt-count').textContent(),
      breeds: await page1.getByRole('list', { name: 'Breeds' }).getByRole('listitem').allTextContents(),
    }

    // Run 2 in fresh browser context B
    const page2 = await session({ scenario: 'retry-success' })
    await page2.getByRole('button', { name: 'Retry' }).click()
    await expect(page2.getByTestId('content')).toBeVisible()
    const result2 = {
      attempts: await page2.getByTestId('attempt-count').textContent(),
      breeds: await page2.getByRole('list', { name: 'Breeds' }).getByRole('listitem').allTextContents(),
    }

    expect(result1).toEqual(result2)
    return { run1: result1, run2: result2, agreed: true }
  },
)

main()
