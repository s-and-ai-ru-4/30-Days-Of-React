// Playwright check for applied lab R19-T055 (Day 8, quantity control).
// Run from the repository root:  node 08_Day_States/applied-labs/r19-t055/check.mjs
// Add --serve to keep the lab running on localhost for a manual look.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T055'
const COMMAND = 'node 08_Day_States/applied-labs/r19-t055/check.mjs'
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

const fixtures = JSON.parse(await readFile(path.join(labDir, 'fixtures.json'), 'utf8'))

// Clicks through a sequence and records the value shown after every click.
async function runSequence(page, sequence) {
  const shown = []
  for (const [i, op] of sequence.ops.entries()) {
    const name = op === '+' ? 'Increase quantity' : 'Decrease quantity'
    await page.getByRole('button', { name }).click()
    await expect(page.getByTestId('quantity')).toHaveText(String(sequence.expectedAfterEachOp[i]))
    shown.push(Number(await page.getByTestId('quantity').textContent()))
  }
  const writes = await page.evaluate(() => window.__labStorage.writes)
  return { shown, writes }
}

for (const sequence of fixtures.sequences) {
  test(
    sequence.name,
    {
      input: { storageSeed: sequence.storageSeed, ops: sequence.ops },
      expected: { shown: sequence.expectedAfterEachOp, writes: sequence.expectedWrites },
    },
    async ({ session }) => {
      const page = await session({ storageSeed: sequence.storageSeed })
      const actual = await runSequence(page, sequence)
      expect(actual.shown).toEqual(sequence.expectedAfterEachOp)
      expect(actual.writes).toEqual(sequence.expectedWrites)
      return actual
    },
  )
}

test(
  'two isolated runs of every fixture agree',
  { input: 'all fixture sequences, each run in two fresh browser contexts', expected: 'identical transcripts' },
  async ({ session }) => {
    const transcripts = []
    for (let run = 0; run < 2; run++) {
      const transcript = []
      for (const sequence of fixtures.sequences) {
        const page = await session({ storageSeed: sequence.storageSeed })
        transcript.push(await runSequence(page, sequence))
      }
      transcripts.push(transcript)
    }
    expect(transcripts[1]).toEqual(transcripts[0])
    return { runs: 2, sequences: fixtures.sequences.length, identical: true }
  },
)

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
