// Playwright check for applied lab R19-T047 (Day 26, Context scope).
// Run from the repository root:  node 26_Context/applied-labs/r19-t047/check.mjs
// Add --serve to keep the lab running on localhost for manual inspection.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T047'
const COMMAND = 'node 26_Context/applied-labs/r19-t047/check.mjs'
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
  'contract: toggling root theme updates all consumers within the provider',
  { input: 'click "Toggle Root Theme"', expected: { root1: 'dark', root2: 'dark' } },
  async ({ session }) => {
    const page = await session()
    const r1 = page.getByTestId('theme-value-root-1')
    const r2 = page.getByTestId('theme-value-root-2')
    await expect(r1).toHaveText('light')
    await expect(r2).toHaveText('light')

    await page.getByRole('button', { name: 'Toggle Root Theme' }).click()
    await expect(r1).toHaveText('dark')
    await expect(r2).toHaveText('dark')

    return { root1: await r1.textContent(), root2: await r2.textContent() }
  },
)

test(
  'contract: independently provided subtree maintains its own state across root toggles',
  { input: 'toggle root theme twice, then toggle nested theme', expected: { nestedRemainsIsolated: true } },
  async ({ session }) => {
    const page = await session()
    const nested = page.getByTestId('theme-value-nested-1')
    await expect(nested).toHaveText('dark')

    // Toggle root from light -> dark
    await page.getByRole('button', { name: 'Toggle Root Theme' }).click()
    await expect(page.getByTestId('theme-value-root-1')).toHaveText('dark')
    // Nested consumer should still be 'dark'
    await expect(nested).toHaveText('dark')

    // Toggle nested subtree from dark -> light
    await page.getByRole('button', { name: 'Toggle Nested Theme' }).click()
    await expect(nested).toHaveText('light')
    // Root consumers remain 'dark'
    await expect(page.getByTestId('theme-value-root-1')).toHaveText('dark')

    return { nestedIndependent: true }
  },
)

test(
  'contribution focus: demonstrates error state on empty/invalid input and recovers on valid input without restart',
  { input: ['submit empty string ""', 'submit invalid "neon"', 'submit valid "solarized"'], expected: 'error alert appears on invalid, clears and updates theme on valid' },
  async ({ session }) => {
    const page = await session()
    const input = page.getByLabel('Custom Theme Input')
    const applyBtn = page.getByRole('button', { name: 'Apply Custom Theme' })
    const r1 = page.getByTestId('theme-value-root-1')

    // Step 1: Submit empty input
    await input.fill('   ')
    await applyBtn.click()
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(alert).toHaveText('Theme name cannot be empty.')
    await expect(r1).toHaveText('light') // theme preserved

    // Step 2: Submit invalid theme name
    await input.fill('neon')
    await applyBtn.click()
    await expect(alert).toHaveText('Invalid theme "neon". Allowed: light, dark, solarized.')
    await expect(r1).toHaveText('light')

    // Step 3: Recover with valid input without restarting app
    await input.fill('solarized')
    await applyBtn.click()
    await expect(page.getByRole('alert')).toHaveCount(0) // alert dismissed
    await expect(r1).toHaveText('solarized')
    await expect(page.getByTestId('theme-value-root-2')).toHaveText('solarized')

    return { recoveredTheme: await r1.textContent(), alertDismissed: true }
  },
)

main()
