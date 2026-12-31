// Renders the same résumés with two builds of the theme and compares every pixel of the web page and the PDF.
//
// Usage: node .github/scripts/visual-regression/compare.js <base-dir> <head-dir> <report.html>
//
// Both directories need a built theme in dist. Writes changed=true or changed=false to $GITHUB_OUTPUT.
// Differences are not an error, but a page that can't be rendered is.
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import resumes from './resumes.js'

const [baseDir, headDir, reportFile] = process.argv.slice(2)
if (!baseDir || !headDir || !reportFile) {
  console.error('usage: compare.js <base-dir> <head-dir> <report.html>')
  process.exit(2)
}

const desktop = { width: 1280, height: 800 }
const screens = {
  'Desktop, light': { viewport: desktop, colorScheme: 'light' },
  'Desktop, dark': { viewport: desktop, colorScheme: 'dark' },
  Mobile: { viewport: { width: 390, height: 844 }, colorScheme: 'light' },
}
// Ongoing jobs show how long they have lasted, so today's date must not matter.
const now = new Date('2026-01-01T00:00:00Z')

const loadTheme = dir => import(pathToFileURL(resolve(dir, 'dist/index.js')).href)

async function withPage(browser, html, options, callback) {
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', ...options })
  try {
    const page = await context.newPage()
    await page.clock.setFixedTime(now)
    // Missing fonts or icons would show up as differences, or hide them.
    const failed = []
    page.on('requestfailed', request => failed.push(request.url()))
    page.on('response', response => response.ok() || failed.push(`${response.status()} ${response.url()}`))
    await page.setContent(html)
    await page.evaluate(() => document.fonts.ready)
    if (failed.length) throw new Error(`Could not load:\n${failed.join('\n')}`)
    return await callback(page)
  } finally {
    await context.close()
  }
}

function pdfToImages(pdf) {
  const dir = mkdtempSync(join(tmpdir(), 'visual-regression-'))
  try {
    execFileSync('pdftoppm', ['-r', '110', '-png', '-', join(dir, 'page')], { input: pdf })
    // pdftoppm pads the page numbers, so the names sort correctly.
    return readdirSync(dir)
      .sort()
      .map(file => readFileSync(join(dir, file)))
  } finally {
    rmSync(dir, { recursive: true })
  }
}

/** Returns the PNG images of a page by view, such as "Mobile" or "PDF page 1". */
async function capture(browser, html) {
  const images = {}
  for (const [view, options] of Object.entries(screens)) {
    images[view] = await withPage(browser, html, options, page =>
      page.screenshot({ fullPage: true, animations: 'disabled' }),
    )
  }
  const pdf = await withPage(browser, html, {}, page => page.pdf({ format: 'A4', printBackground: true }))
  pdfToImages(pdf).forEach((image, i) => (images[`PDF page ${i + 1}`] = image))
  return images
}

/** Returns an image with the differing pixels in red on a faded copy of the new one, or undefined if there are none. */
function diff(before, after) {
  const a = PNG.sync.read(before)
  const b = PNG.sync.read(after)
  const width = Math.max(a.width, b.width)
  const height = Math.max(a.height, b.height)
  const result = new PNG({ width, height })
  let changed = a.width !== b.width || a.height !== b.height

  // Outside of an image there is no pixel, which differs from any color.
  const pixel = (image, x, y) =>
    x < image.width && y < image.height ? image.data.readUInt32BE((y * image.width + x) * 4) : undefined

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = pixel(b, x, y)
      let output = 0xff0000ff
      if (pixel(a, x, y) === color) {
        const gray = ((color >>> 24) + ((color >>> 16) & 0xff) + ((color >>> 8) & 0xff)) / 3
        const faded = Math.round(255 - (255 - gray) * 0.2)
        output = ((faded << 24) | (faded << 16) | (faded << 8) | 0xff) >>> 0
      } else {
        changed = true
      }
      result.data.writeUInt32BE(output, (y * width + x) * 4)
    }
  }
  return changed ? PNG.sync.write(result) : undefined
}

function report(changes, unchanged) {
  const figure = (label, image) =>
    `<figure><figcaption>${label}</figcaption>${
      image ? `<img src="data:image/png;base64,${image.toString('base64')}" alt="">` : '<p>Does not exist</p>'
    }</figure>`
  const sections = changes.map(
    ({ title, before, after, difference }) => `
<section>
<h2>${title}</h2>
<div>${figure('Before', before)}${figure('After', after)}${difference ? figure('Difference', difference) : ''}</div>
</section>`,
  )
  const gallery = unchanged.map(({ title, after }) => figure(title, after))
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visual regression report</title>
<style>
body { margin: 2rem; font-family: system-ui, sans-serif; background: #eee; color: #222 }
section > div, details > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; align-items: start }
figure { margin: 0 }
figcaption { margin-bottom: .5rem; font-weight: bold }
img { max-width: 100%; border: 1px solid #bbb }
summary { margin: 2rem 0 1rem; font-size: 1.5rem; font-weight: bold; cursor: pointer }
</style>
<h1>Visual regression report</h1>
<p>${changes.length} of ${changes.length + unchanged.length} images differ.</p>
${sections.join('\n')}
${gallery.length ? `<details><summary>Identical images (${gallery.length})</summary><div>${gallery.join('\n')}</div></details>` : ''}
</html>
`
}

const [baseTheme, headTheme] = await Promise.all([baseDir, headDir].map(loadTheme))
const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
)
const changes = []
const unchanged = []
try {
  for (const [name, resume] of Object.entries(resumes)) {
    const headHtml = headTheme.render(resume)
    let baseHtml
    try {
      baseHtml = baseTheme.render(resume)
    } catch (error) {
      // A pull request can fix a crash, so there may be nothing to compare with.
      console.warn(`The base theme can't render ${name}: ${error.message}`)
    }
    const [before, after] = await Promise.all([
      baseHtml === undefined ? {} : capture(browser, baseHtml),
      capture(browser, headHtml),
    ])

    for (const view of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const difference = before[view] && after[view] && diff(before[view], after[view])
      const changed = !before[view] || !after[view] || !!difference
      console.log(`${changed ? 'CHANGED  ' : 'identical'} ${name}: ${view}`)
      const images = { title: `${name}: ${view}`, before: before[view], after: after[view], difference }
      ;(changed ? changes : unchanged).push(images)
    }
  }
} finally {
  await browser.close()
}

writeFileSync(reportFile, report(changes, unchanged))
console.log(`${changes.length} of ${changes.length + unchanged.length} images differ`)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changes.length > 0}\n`)
