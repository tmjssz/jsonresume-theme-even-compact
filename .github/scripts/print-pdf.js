// Prints an HTML file to an A4 PDF, with the same page settings as test/pdf.test.js.
//
// Usage: node .github/scripts/print-pdf.js resume.html resume.pdf
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: print-pdf.js <input.html> <output.pdf>')
  process.exit(2)
}

const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(resolve(input)).href)
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: output, format: 'A4', printBackground: true })
} finally {
  await browser.close()
}
