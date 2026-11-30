// Playwright check for applied lab R19-T049 (Day 14, Regression-focused lab).
// Run from the repository root:  node 14_Day_Component_Life_Cycles/applied-labs/r19-t049/check.mjs
// Add --serve to keep the lab running on localhost for manual inspection.
// Add --mutant to run against the inverted-condition mutant and verify tests fail.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T049'
const COMMAND = 'node 14_Day_Component_Life_Cycles/applied-labs/r19-t049/check.mjs'
const labDir = path.dirname(fileURLToPath(import.meta.url))
const workDir = path.resolve(labDir, '../../../work', TASK)

// ---------------------------------------------------------------- harness

async function bundle(mutant = false) {
  // The decisive condition in example.jsx is:
  //   const isError = status === 'error'
  // The one-line mutant inverts it:
  //   const isError = status !== 'error'
  const src = await readFile(path.join(labDir, 'example.jsx'), 'utf8')
  const source = mutant
    ? src.replace(
        'const isError = status === \'error\'',
        'const isError = status !== \'error\' // ONE-LINE MUTANT',
      )
    : src

  const result = await build({
    stdin: {
      contents: source,
      resolveDir: labDir,
      loader: 'jsx',
    },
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

async function runSuite(js) {
  const server = await startServer(js)
  const url = `http://127.0.0.1:${server.address().port}/`
  const browser = await chromium.launch()
  const results = []
  try {
    for (const t of tests) {
      const contexts = []
      const problems = []
      const session = async (lab = {}) => {
        const context = await browser.newContext()
        contexts.push(context)
        const page = await context.newPage()
        page.on('console', (msg) => {
          if (msg.type() === 'error') problems.push(`console.error: ${msg.text()}`)
        })
        page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`))
        await page.addInitScript((value) => { window.__LAB__ = value }, lab)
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
    }
  } finally {
    await browser.close()
    server.close()
  }
  return results
}

async function main() {
  const isMutant = process.argv.includes('--mutant')

  if (process.argv.includes('--serve')) {
    const server = await startServer(await bundle(false))
    const url = `http://127.0.0.1:${server.address().port}/`
    console.log(`${TASK} lab running at ${url} (Ctrl-C to stop)`)
    return
  }

  const versions = {
    node: process.version,
    react: await packageVersion('react'),
    'react-dom': await packageVersion('react-dom'),
    esbuild: await packageVersion('esbuild'),
    '@playwright/test': await packageVersion('@playwright/test'),
  }

  if (isMutant) {
    // --- Run mutant to prove tests catch it ---
    console.log('\n=== MUTANT RUN (expect failures) ===')
    console.log('Mutant: const isError = status !== \'error\'  // condition inverted\n')
    const mutantResults = await runSuite(await bundle(true))
    for (const r of mutantResults) {
      console.log(`${r.status === 'fail' ? 'FAIL' : 'pass'}  ${r.name}`)
    }
    const failed = mutantResults.filter((r) => r.status === 'fail').length
    console.log(`\nMutant: ${failed}/${mutantResults.length} failed (expected ≥1 failure)`)
    await mkdir(workDir, { recursive: true })
    const negLines = [
      `Mutation: const isError = status !== 'error' // ONE-LINE MUTANT\n`,
      ...mutantResults.map((r) =>
        `${r.status === 'fail' ? 'FAIL' : 'pass'}  ${r.name}${r.error ? '\n      ' + r.error.split('\n').slice(0, 6).join('\n      ') : ''}`,
      ),
      `\n${failed}/${mutantResults.length} failed on mutant. Exit code: ${failed > 0 ? 1 : 0}`,
    ]
    await writeFile(path.join(workDir, 'negative-run.txt'), negLines.join('\n'))
    console.log(`\nSaved to work/${TASK}/negative-run.txt`)
    if (failed === 0) {
      console.error('ERROR: mutant was not caught by any test!')
      process.exitCode = 1
    }
    return
  }

  // --- Normal run ---
  console.log('=== CORRECT IMPLEMENTATION RUN ===\n')
  const results = await runSuite(await bundle(false))
  for (const r of results) {
    console.log(`${r.status === 'fail' ? 'FAIL' : 'pass'}  ${r.name}${r.error ? `\n      ${r.error.split('\n').join('\n      ')}` : ''}`)
  }

  await mkdir(workDir, { recursive: true })
  const report = { task: TASK, command: COMMAND, ranAt: new Date().toISOString(), versions, results }
  await writeFile(path.join(workDir, 'results.json'), JSON.stringify(report, null, 2) + '\n')
  const cell = (v) => '`' + JSON.stringify(v ?? null).replace(/\|/g, '\\|') + '`'
  const mdLines = [
    `# ${TASK} check results`,
    '',
    `Command: \`${COMMAND}\`  `,
    `Ran at: ${report.ranAt}`,
    '',
    '## Tool versions',
    '',
    ...Object.entries(versions).map(([n, v]) => `- ${n}: ${v}`),
    '',
    '## Results',
    '',
    '| Test | Input | Expected | Actual | Status |',
    '| --- | --- | --- | --- | --- |',
    ...results.map((r) => `| ${r.name} | ${cell(r.input)} | ${cell(r.expected)} | ${cell(r.actual)} | ${r.status} |`),
    '',
  ]
  await writeFile(path.join(workDir, 'results.md'), mdLines.join('\n'))

  const failed = results.filter((r) => r.status === 'fail').length
  console.log(`\n${results.length - failed}/${results.length} passed. Evidence: work/${TASK}/`)
  if (results.length === 0 || failed > 0) process.exitCode = 1
}

// ---------------------------------------------------------------- lab tests

test(
  'contract: 200 success fixture loads data without live network',
  { input: { scenario: 'success' }, expected: { breedsCount: 3, firstBreed: 'Abyssinian' } },
  async ({ session }) => {
    const page = await session({ scenario: 'success' })
    const content = page.getByTestId('content')
    await expect(content).toBeVisible()
    const breeds = page.getByRole('list', { name: 'Breeds' }).getByRole('listitem')
    await expect(breeds).toHaveCount(3)
    await expect(breeds.first()).toContainText('Abyssinian')
    return { breedsCount: 3, firstBreed: 'Abyssinian' }
  },
)

test(
  'contract: rejected request shows error alert and Retry button — no content visible',
  { input: { scenario: 'failure' }, expected: { alertVisible: true, retryVisible: true } },
  async ({ session }) => {
    const page = await session({ scenario: 'failure' })
    // Decisive condition: status === 'error' must render the alert
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(page.getByTestId('error-message')).toContainText('Network error')
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
    await expect(page.getByTestId('content')).toHaveCount(0)
    return { alertVisible: true, retryVisible: true }
  },
)

test(
  'regression focus: decisive condition — alert is shown ONLY on error status, not on success',
  { input: { scenario: 'success' }, expected: 'zero alert elements on successful load' },
  async ({ session }) => {
    const page = await session({ scenario: 'success' })
    await expect(page.getByTestId('content')).toBeVisible()
    // The mutant (status !== 'error') would render alert on success — this catches it
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0)
    return { alertOnSuccess: 0 }
  },
)

test(
  'contract: retry recovers from failure to success',
  { input: { scenario: 'retry-success', steps: ['load fails', 'click Retry'] }, expected: { breedsCount: 3 } },
  async ({ session }) => {
    const page = await session({ scenario: 'retry-success' })
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByTestId('content')).toBeVisible()
    const breeds = page.getByRole('list', { name: 'Breeds' }).getByRole('listitem')
    await expect(breeds).toHaveCount(3)
    await expect(page.getByRole('alert')).toHaveCount(0)
    return { breedsCount: 3 }
  },
)

main()
