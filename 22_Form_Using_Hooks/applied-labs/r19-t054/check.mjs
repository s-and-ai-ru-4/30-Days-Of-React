// Playwright check for applied lab R19-T054 (Day 22, effect cleanup).
// Run from the repository root:  node 22_Form_Using_Hooks/applied-labs/r19-t054/check.mjs
// Add --serve to keep the lab running on localhost for a manual look.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T054'
const COMMAND = 'node 22_Form_Using_Hooks/applied-labs/r19-t054/check.mjs'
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

// Model of the invariant: what the source and the page must look like given the
// operations so far. The check compares the page with it after every operation.
function createModel() {
  const model = { channel: 'news', showFeed: true, messages: [] }
  return {
    apply(op) {
      const [kind, arg, text] = op.split(' ')
      if (kind === 'channel') {
        if (arg !== model.channel) model.messages = []
        model.channel = arg
      } else if (kind === 'hide') {
        model.showFeed = false
      } else if (kind === 'show') {
        model.showFeed = true
        model.messages = []
      } else if (kind === 'emit' && model.showFeed && arg === model.channel) {
        model.messages.push(text)
      }
    },
    expected() {
      return {
        listeners: model.showFeed ? { [model.channel]: 1 } : {},
        messages: model.showFeed ? [...model.messages] : null,
      }
    },
  }
}

async function perform(page, op) {
  const [kind, arg, text] = op.split(' ')
  if (kind === 'channel') await page.getByLabel('Channel:').selectOption(arg)
  else if (kind === 'hide') await page.getByLabel('Show feed').uncheck()
  else if (kind === 'show') await page.getByLabel('Show feed').check()
  else if (kind === 'emit') await page.evaluate(([c, m]) => window.__labSource.emit(c, m), [arg, text])
}

async function observe(page, expected) {
  const feed = page.getByRole('region', { name: 'Feed' })
  if (expected.messages === null) await expect(feed).toHaveCount(0)
  else if (expected.messages.length === 0) await expect(feed.getByText('No messages yet.')).toBeVisible()
  else await expect(page.getByTestId('messages').getByRole('listitem')).toHaveText(expected.messages)
  const messages = expected.messages === null ? null : expected.messages.length === 0 ? [] : await page.getByTestId('messages').getByRole('listitem').allTextContents()
  const listeners = await page.evaluate(() => window.__labSource.activeListeners())
  return { listeners, messages }
}

async function runOps(page, ops) {
  const model = createModel()
  const transcript = [{ op: 'load', ...(await observe(page, model.expected())) }]
  expect(transcript[0]).toEqual({ op: 'load', ...model.expected() })
  for (const op of ops) {
    await perform(page, op)
    model.apply(op)
    const expected = model.expected()
    const actual = await observe(page, expected)
    expect(actual, `after "${op}"`).toEqual(expected)
    transcript.push({ op, ...actual })
  }
  return transcript
}

test(
  'contract: changing channel removes the old subscription',
  { input: ['emit news n1', 'channel sports', 'emit news n2', 'emit sports s1'], expected: 'news listeners 0, sports 1; only s1 shown after the switch' },
  async ({ session }) => {
    const page = await session()
    const transcript = await runOps(page, ['emit news n1', 'channel sports', 'emit news n2', 'emit sports s1'])
    expect(transcript.at(-1).listeners).toEqual({ sports: 1 })
    return transcript
  },
)

test(
  'contract: unmount leaves zero active listeners',
  { input: ['emit news n1', 'hide', 'emit news n2'], expected: 'listeners {} after hide; no errors from the late emit' },
  async ({ session }) => {
    const page = await session()
    const transcript = await runOps(page, ['emit news n1', 'hide', 'emit news n2'])
    expect(transcript.at(-1).listeners).toEqual({})
    return transcript
  },
)

test(
  'invariant holds across a longer sequence',
  {
    input: ['emit news n1', 'emit sports s1', 'channel sports', 'emit sports s2', 'emit news n2', 'channel news', 'channel sports', 'emit sports s3', 'hide', 'emit sports s4', 'show', 'emit sports s5', 'channel news', 'hide'],
    expected: 'page and listener counts match the model after every operation',
  },
  async ({ session }) => {
    const page = await session()
    return runOps(page, ['emit news n1', 'emit sports s1', 'channel sports', 'emit sports s2', 'emit news n2', 'channel news', 'channel sports', 'emit sports s3', 'hide', 'emit sports s4', 'show', 'emit sports s5', 'channel news', 'hide'])
  },
)

test(
  'selecting the current channel again does not resubscribe',
  { input: ['emit news n1', 'channel news', 'emit news n2'], expected: 'messages n1, n2 kept; one news listener' },
  async ({ session }) => {
    const page = await session()
    return runOps(page, ['emit news n1', 'channel news', 'emit news n2'])
  },
)

test(
  'the Send form emits on the selected channel',
  { input: 'type "hello" and press Send on #news; type "   " and press Send', expected: 'one message "hello"; the blank draft is not sent' },
  async ({ session }) => {
    const page = await session()
    await page.getByLabel('Message:').fill('hello')
    await page.getByRole('button', { name: 'Send' }).click()
    await page.getByLabel('Message:').fill('   ')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByTestId('messages').getByRole('listitem')).toHaveText(['hello'])
    return { messages: await page.getByTestId('messages').getByRole('listitem').allTextContents() }
  },
)

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
