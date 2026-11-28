// Playwright check for applied lab R19-T050 (Day 30, task board).
// Run from the repository root:  node 30_conclusions/applied-labs/r19-t050/check.mjs
// Add --serve to keep the lab running on localhost for a manual look.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T050'
const COMMAND = 'node 30_conclusions/applied-labs/r19-t050/check.mjs'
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

const EMPTY = { tasks: [] }

async function addTask(page, title) {
  await page.getByLabel('New task').fill(title)
  await page.getByRole('button', { name: 'Add task' }).click()
}
const tasks = (page) => page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')
const filterButton = (page, name) => page.getByRole('group', { name: 'Filter tasks' }).getByRole('button', { name })
const statusText = (page) => page.getByRole('status')

test(
  'contract: add two, complete one, filter completed leaves exactly one',
  { input: { fixture: EMPTY, steps: ['add "Buy milk"', 'add "Call Sam"', 'complete "Buy milk"', 'filter Completed'] }, expected: ['Buy milk'] },
  async ({ session }) => {
    const page = await session({ fixture: EMPTY })
    await addTask(page, 'Buy milk')
    await expect(statusText(page)).toHaveText('Added "Buy milk".')
    await addTask(page, 'Call Sam')
    await expect(tasks(page)).toHaveText(['Buy milk', 'Call Sam'])
    await page.getByLabel('Buy milk').check()
    await expect(statusText(page)).toHaveText('Completed "Buy milk".')
    await filterButton(page, 'Completed').click()
    await expect(filterButton(page, 'Completed')).toHaveAttribute('aria-pressed', 'true')
    await expect(tasks(page)).toHaveCount(1)
    await expect(tasks(page)).toHaveText(['Buy milk'])
    await expect(statusText(page)).toHaveText('Showing 1 completed task.')
    await expect(page.getByTestId('summary')).toHaveText('2 tasks, 1 completed')
    return { shown: await tasks(page).allTextContents(), status: await statusText(page).textContent() }
  },
)

for (const blank of ['', '   ']) {
  test(
    `rejects blank title ${JSON.stringify(blank)}`,
    { input: { fixture: EMPTY, title: blank }, expected: 'alert "Task title cannot be empty.", aria-invalid, no task added' },
    async ({ session }) => {
      const page = await session({ fixture: EMPTY })
      await addTask(page, blank)
      await expect(page.getByRole('alert')).toHaveText('Task title cannot be empty.')
      const input = page.getByLabel('New task')
      await expect(input).toHaveAttribute('aria-invalid', 'true')
      await expect(input).toHaveAccessibleDescription('Task title cannot be empty.')
      await expect(tasks(page)).toHaveCount(0)
      // A valid title afterwards clears the error.
      await addTask(page, 'Real task')
      await expect(page.getByRole('alert')).toHaveCount(0)
      await expect(input).toHaveAttribute('aria-invalid', 'false')
      await expect(tasks(page)).toHaveText(['Real task'])
      return { afterBlank: 0, afterValid: await tasks(page).allTextContents() }
    },
  )
}

test(
  'loads the local fixture and filters it',
  { input: 'fixtures.json (3 tasks, 1 completed)', expected: { All: 3, Active: 2, Completed: 1 } },
  async ({ session }) => {
    const page = await session()
    const counts = {}
    for (const filter of ['All', 'Active', 'Completed']) {
      await filterButton(page, filter).click()
      counts[filter] = await tasks(page).count()
    }
    expect(counts).toEqual({ All: 3, Active: 2, Completed: 1 })
    await expect(tasks(page)).toHaveText(['Review Day 22 forms'])
    return counts
  },
)

test(
  'reopening a task moves it back to Active',
  { input: 'fixture; filter Completed; untick "Review Day 22 forms"; filter Active', expected: 'Completed list empty; Active has 3' },
  async ({ session }) => {
    const page = await session()
    await filterButton(page, 'Completed').click()
    // The row leaves the Completed view as soon as it is unticked, so click rather than uncheck().
    await page.getByLabel('Review Day 22 forms').click()
    await expect(statusText(page)).toHaveText('Reopened "Review Day 22 forms".')
    await expect(tasks(page)).toHaveCount(0)
    await filterButton(page, 'Active').click()
    await expect(tasks(page)).toHaveCount(3)
    await expect(statusText(page)).toHaveText('Showing 3 active tasks.')
    return { active: await tasks(page).allTextContents() }
  },
)

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
