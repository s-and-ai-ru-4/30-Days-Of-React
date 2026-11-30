// Playwright check for applied lab R19-T048 (Day 21, State-hook transitions).
// Run from the repository root:  node 21_Introducing_Hooks/applied-labs/r19-t048/check.mjs
// Add --serve to keep the lab running on localhost for manual inspection.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T048'
const COMMAND = 'node 21_Introducing_Hooks/applied-labs/r19-t048/check.mjs'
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
  'contract: two queued functional updates produce +2 in a single batch',
  { input: { initialCount: 10, action: 'Queue +2' }, expected: { count: '12', operations: '2', rendersDelta: 1 } },
  async ({ session }) => {
    const page = await session({ initialCount: 10 })
    await expect(page.getByTestId('count-value')).toHaveText('10')
    const initialRenders = Number(await page.getByTestId('render-count').textContent())

    await page.getByRole('button', { name: 'Queue +2' }).click()
    await expect(page.getByTestId('count-value')).toHaveText('12')
    await expect(page.getByTestId('operation-count')).toHaveText('2')
    const afterRenders = Number(await page.getByTestId('render-count').textContent())
    expect(afterRenders - initialRenders).toBe(1)

    return { count: '12', operations: '2', rendersDelta: afterRenders - initialRenders }
  },
)

test(
  'contract: reset restores the initial prop value',
  { input: { initialCount: 10, steps: ['Queue +2', 'Queue +2', 'Reset'] }, expected: { beforeReset: '14', afterReset: '10' } },
  async ({ session }) => {
    const page = await session({ initialCount: 10 })
    const queueBtn = page.getByRole('button', { name: 'Queue +2' })
    await queueBtn.click()
    await queueBtn.click()
    await expect(page.getByTestId('count-value')).toHaveText('14')

    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(page.getByTestId('count-value')).toHaveText('10')
    await expect(page.getByTestId('initial-value')).toHaveText('10')

    return { beforeReset: '14', afterReset: await page.getByTestId('count-value').textContent() }
  },
)

test(
  'contribution focus: bounded input-scale experiment across 3 sizes (5, 25, 100) reporting operation and render counts',
  { input: { sizes: [5, 25, 100] }, expected: 'exact final count matching interaction count for each bounded size' },
  async ({ session }) => {
    const sizes = [5, 25, 100]
    const measurements = []

    for (const n of sizes) {
      const page = await session({ initialCount: 0 })
      const btn = page.getByRole('button', { name: 'Increment +1' })
      for (let i = 0; i < n; i++) {
        await btn.click()
      }
      await expect(page.getByTestId('count-value')).toHaveText(String(n))
      await expect(page.getByTestId('operation-count')).toHaveText(String(n))
      const renders = Number(await page.getByTestId('render-count').textContent())
      measurements.push({ size: n, finalCount: n, operations: n, renders })
    }

    return { measurements }
  },
)

main()
