// Playwright check for applied lab R19-T052 (Day 13, stale request cleanup).
// Run from the repository root:  node 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052/check.mjs
// Add --serve to keep the lab running on localhost for a manual look.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T052'
const COMMAND = 'node 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052/check.mjs'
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

async function lookUp(page, value) {
  await page.getByLabel('User id:').fill(value)
  await page.getByRole('button', { name: 'Look up' }).click()
}

const status = (page) => page.getByRole('status')
const events = (page) => page.evaluate(() => window.__labEvents)
const resolveRequest = (page, index) => page.evaluate((i) => window.__labResolve(i), index)

test(
  'slow response for A cannot overwrite newer response for B',
  { input: 'look up ada, look up bob, resolve bob, then resolve ada', expected: 'shows Bob Kahn; ada ignored as superseded' },
  async ({ session }) => {
    const page = await session({ manual: true })
    await lookUp(page, 'ada')
    await lookUp(page, 'bob')
    expect(await page.evaluate(() => window.__labRequests())).toEqual(['ada', 'bob'])
    await resolveRequest(page, 1)
    await expect(status(page)).toHaveText('Bob Kahn (United States)')
    await resolveRequest(page, 0)
    await expect.poll(() => events(page)).toContainEqual({ type: 'ignored', id: 'ada', request: 1, reason: 'superseded' })
    await expect(status(page)).toHaveText('Bob Kahn (United States)')
    return { shown: await status(page).textContent(), events: await events(page) }
  },
)

test(
  'A resolving first while B is pending is still dropped',
  { input: 'look up ada, look up bob, resolve ada, then resolve bob', expected: 'still loading bob after ada resolves; then Bob Kahn' },
  async ({ session }) => {
    const page = await session({ manual: true })
    await lookUp(page, 'ada')
    await lookUp(page, 'bob')
    await resolveRequest(page, 0)
    await expect.poll(() => events(page)).toContainEqual({ type: 'ignored', id: 'ada', request: 1, reason: 'superseded' })
    await expect(status(page)).toHaveText('Loading "bob"...')
    await resolveRequest(page, 1)
    await expect(status(page)).toHaveText('Bob Kahn (United States)')
    const applied = (await events(page)).filter((e) => e.type === 'applied')
    expect(applied).toEqual([{ type: 'applied', id: 'bob', request: 2 }])
    return { shown: await status(page).textContent(), applied }
  },
)

test(
  'injected real delays: ada 300 ms, bob 20 ms',
  { input: { delays: { ada: 300, bob: 20 }, lookups: ['ada', 'bob'] }, expected: 'Bob Kahn after both timers fire' },
  async ({ session }) => {
    const page = await session({ delays: { ada: 300, bob: 20 } })
    await lookUp(page, 'ada')
    await lookUp(page, 'bob')
    await expect.poll(() => events(page)).toContainEqual({ type: 'ignored', id: 'ada', request: 1, reason: 'superseded' })
    await expect(status(page)).toHaveText('Bob Kahn (United States)')
    return { shown: await status(page).textContent(), events: await events(page) }
  },
)

test(
  'no state update after unmount',
  { input: 'look up ada, untick "Show lookup", resolve ada', expected: 'ada ignored as unmounted; nothing applied; no console errors' },
  async ({ session }) => {
    const page = await session({ manual: true })
    await lookUp(page, 'ada')
    await page.getByLabel('Show lookup').uncheck()
    await expect(page.getByLabel('User id:')).toHaveCount(0)
    await resolveRequest(page, 0)
    await expect.poll(() => events(page)).toContainEqual({ type: 'ignored', id: 'ada', request: 1, reason: 'unmounted' })
    const applied = (await events(page)).filter((e) => e.type === 'applied')
    expect(applied).toEqual([])
    return { events: await events(page) }
  },
)

for (const [input, message] of [
  ['', 'Enter a user id.'],
  ['   ', 'Enter a user id.'],
  ['ad@', 'User ids use letters only.'],
  ['ada 2', 'User ids use letters only.'],
]) {
  test(
    `rejects ${JSON.stringify(input)} without a request`,
    { input, expected: message },
    async ({ session }) => {
      const page = await session({ manual: true })
      await lookUp(page, input)
      await expect(status(page)).toHaveText(message)
      expect(await page.evaluate(() => window.__labRequests())).toEqual([])
      return { shown: await status(page).textContent(), requests: [] }
    },
  )
}

test(
  'an empty submit retires the request in flight',
  { input: 'look up ada, submit an empty box, resolve ada', expected: 'stays on "Enter a user id."; ada ignored as superseded' },
  async ({ session }) => {
    const page = await session({ manual: true })
    await lookUp(page, 'ada')
    await lookUp(page, '')
    await resolveRequest(page, 0)
    await expect.poll(() => events(page)).toContainEqual({ type: 'ignored', id: 'ada', request: 1, reason: 'superseded' })
    await expect(status(page)).toHaveText('Enter a user id.')
    return { shown: await status(page).textContent(), events: await events(page) }
  },
)

test(
  'unknown id shows an empty result',
  { input: '  ZED  ', expected: 'No user found for "zed".' },
  async ({ session }) => {
    const page = await session({ manual: true })
    await lookUp(page, '  ZED  ')
    expect(await page.evaluate(() => window.__labRequests())).toEqual(['zed'])
    await resolveRequest(page, 0)
    await expect(status(page)).toHaveText('No user found for "zed".')
    return { shown: await status(page).textContent() }
  },
)

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
