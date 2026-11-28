// Playwright check for applied lab R19-T053 (Day 16, list and detail).
// Run from the repository root:  node 16_Higher_Order_Component/applied-labs/r19-t053/check.mjs
// Add --serve to keep the lab running on localhost for a manual look.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T053'
const COMMAND = 'node 16_Higher_Order_Component/applied-labs/r19-t053/check.mjs'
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

const table = JSON.parse(await readFile(path.join(labDir, 'expected.json'), 'utf8'))

// Simpler reference implementation, written separately from example.jsx: plain
// functions, no React. Given the records and a list of steps it says what the detail
// panel must show after each step.
function referenceDetail(records, selectedId) {
  const record = records.find((r) => r.id === selectedId)
  if (!record) return { title: 'No record selected', body: 'Pick a country from the list.' }
  return { title: record.name, body: `Capital: ${record.capital}` }
}
function referenceRun(records, steps) {
  let selectedId = null
  return steps.map((step) => {
    if (step === 'clear') selectedId = null
    else selectedId = records.find((r) => step === `select ${r.name}`).id
    return referenceDetail(records, selectedId)
  })
}

const nextFrame = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())))

async function readPanel(page) {
  return {
    title: await page.getByTestId('detail-title').textContent(),
    body: await page.getByTestId('detail-body').textContent(),
  }
}

test(
  'expected-result table agrees with the reference implementation',
  { input: 'expected.json sequences', expected: 'every row matches referenceRun' },
  async () => {
    for (const sequence of table.sequences) {
      const fromTable = sequence.expected.map(({ title, body }) => ({ title, body }))
      expect(fromTable, sequence.name).toEqual(referenceRun(table.records, sequence.steps))
    }
    return { sequencesCompared: table.sequences.length }
  },
)

for (const sequence of table.sequences) {
  test(sequence.name, { input: sequence.steps, expected: sequence.expected }, async ({ session }) => {
    const page = await session()
    // On load: empty state, and each panel committed exactly once.
    expect(await readPanel(page)).toEqual(referenceDetail(table.records, null))
    expect(await page.evaluate(() => ({ ...window.__labRenders }))).toEqual({ RecordList: 1, RecordDetail: 1 })

    const actual = []
    const reference = referenceRun(table.records, sequence.steps)
    for (const [i, step] of sequence.steps.entries()) {
      const before = await page.evaluate(() => ({ ...window.__labRenders }))
      const listHtml = await page.getByRole('navigation', { name: 'Countries' }).innerHTML()

      if (step === 'clear') await page.getByRole('button', { name: 'Clear selection' }).click()
      else await page.getByRole('button', { name: step.replace('select ', ''), exact: true }).click()

      await expect(page.getByTestId('detail-title')).toHaveText(sequence.expected[i].title)
      await nextFrame(page)
      const after = await page.evaluate(() => ({ ...window.__labRenders }))
      const row = {
        ...(await readPanel(page)),
        listUpdates: after.RecordList - before.RecordList,
        detailUpdates: after.RecordDetail - before.RecordDetail,
      }
      actual.push(row)

      expect(row, `step ${i + 1}: ${step}`).toEqual(sequence.expected[i])
      expect({ title: row.title, body: row.body }, `step ${i + 1} vs reference`).toEqual(reference[i])
      expect(await page.getByRole('navigation', { name: 'Countries' }).innerHTML(), 'list markup unchanged').toBe(listHtml)
    }
    if (sequence.steps.length === 0) {
      await expect(page.getByRole('button', { name: 'Clear selection' })).toHaveCount(0)
      actual.push(await readPanel(page))
    }
    return actual
  })
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
