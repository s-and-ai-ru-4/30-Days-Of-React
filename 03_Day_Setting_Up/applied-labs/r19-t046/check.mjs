// Playwright check for applied lab R19-T046 (Day 3, JSX escaping).
// Run from the repository root:  node 03_Day_Setting_Up/applied-labs/r19-t046/check.mjs
// Add --serve to keep the lab running on localhost for manual inspection.
import http from 'node:http'
import path from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, expect } from '@playwright/test'

const TASK = 'R19-T046'
const COMMAND = 'node 03_Day_Setting_Up/applied-labs/r19-t046/check.mjs'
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
      let alertFired = false

      const session = async (lab = {}) => {
        const context = await browser.newContext()
        contexts.push(context)
        const page = await context.newPage()
        page.on('dialog', async (dialog) => {
          alertFired = true
          problems.push(`dialog: ${dialog.type()} "${dialog.message()}"`)
          await dialog.dismiss()
        })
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
        actual = await t.fn({ session, getAlertFired: () => alertFired })
        expect(problems, 'console, page errors, or unexpected dialogs').toEqual([])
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
  'contract: product card renders with title and useful image alt text',
  { input: 'default product card', expected: { title: 'Minimalist Desk Lamp', alt: 'non-empty useful description' } },
  async ({ session }) => {
    const page = await session()
    const card = page.getByRole('article', { name: 'Product Card' })
    await expect(card).toBeVisible()
    await expect(page.getByTestId('product-title')).toHaveText('Minimalist Desk Lamp')
    const img = page.getByTestId('product-image')
    await expect(img).toBeVisible()
    const alt = await img.getAttribute('alt')
    expect(alt).toBeTruthy()
    expect(alt.length).toBeGreaterThan(15)
    return { title: 'Minimalist Desk Lamp', altText: alt }
  },
)

test(
  'contract: script tag in description renders safely as text without execution',
  { input: { description: '<script>alert(1)</script>' }, expected: 'literal text "<script>alert(1)</script>", no script DOM node, no alert dialog' },
  async ({ session, getAlertFired }) => {
    const page = await session({ description: '<script>alert(1)</script>' })
    const desc = page.getByTestId('product-description')
    await expect(desc).toHaveText('<script>alert(1)</script>')

    // Verify no script tag was inserted into the DOM
    const scripts = await page.evaluate(() => document.querySelectorAll('script:not([src])').length)
    expect(scripts).toBe(0)
    expect(getAlertFired()).toBe(false)

    return { renderedText: await desc.textContent(), scriptsInjected: scripts, alertFired: getAlertFired() }
  },
)

test(
  'contribution focus: worked explanation outlines input through intermediate AST to output',
  { input: 'worked explanation inspection', expected: 'step-input, step-intermediate, step-output rendered' },
  async ({ session }) => {
    const page = await session({ description: '<script>alert(1)</script>' })
    const explanation = page.getByTestId('worked-explanation')
    await expect(explanation).toBeVisible()
    await expect(page.getByTestId('step-input')).toContainText('<script>alert(1)</script>')
    await expect(page.getByTestId('step-intermediate')).toContainText('React Element')
    await expect(page.getByTestId('step-output')).toContainText('DOM TextNode')
    const astText = await page.getByTestId('intermediate-ast').textContent()
    expect(astText).toContain('"children": "<script>alert(1)</script>"')
    return { explanationVisible: true, astContainsInput: true }
  },
)

test(
  'interactive: user input updates card and explanation dynamically',
  { input: 'fill textarea with "Fresh update & test"', expected: 'rendered text reflects updated input safely' },
  async ({ session }) => {
    const page = await session()
    const textarea = page.getByLabel('Edit description input')
    await textarea.fill('Fresh update & test')
    await expect(page.getByTestId('product-description')).toHaveText('Fresh update & test')
    await expect(page.getByTestId('raw-input-value')).toHaveText('Fresh update & test')
    return { updatedText: 'Fresh update & test' }
  },
)

main()
