import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { render } from '../index.js'

let browser
// Give Playwright time to report its own 30-second launch timeout on cold CI runners.
beforeAll(async () => {
  browser = await chromium.launch(
    process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
  )
}, 35_000)
afterAll(async () => browser?.close())

async function printPages(resume) {
  const page = await browser.newPage({ offline: true, timezoneId: 'UTC' })
  try {
    await page.setContent(render(resume))
    const pdf = await page.pdf({ format: 'A4', printBackground: true })
    // Poppler separates printed pages with form feeds.
    return execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' }).trimEnd().split('\f')
  } finally {
    await page.close()
  }
}

const role = (name, count) => ({
  name,
  position: `${name}Role`,
  highlights: Array.from({ length: count }, (_, i) => `${name}Task${i + 1}.`),
})

it('moves a short job and its highlights together when the page fills up', async () => {
  const pages = await printPages({ work: [role('First', 46), role('Second', 10)] })
  expect(pages).toHaveLength(2)
  expect(pages[0]).toContain('FirstTask46.')
  expect(pages[1]).toContain('SecondRole')
  expect(pages[1]).toContain('SecondTask10.')
})

it('keeps a section heading with its first entry', async () => {
  const pages = await printPages({
    work: [role('First', 46)],
    education: [{ institution: 'Academy', courses: role('Course', 10).highlights }],
  })
  expect(pages).toHaveLength(2)
  expect(pages[1]).toContain('Education')
  expect(pages[1]).toContain('Academy')
  expect(pages[1]).toContain('CourseTask10.')
})

it('allows a job longer than a page to flow without losing highlights', async () => {
  const job = role('Long', 90)
  const pages = await printPages({ work: [job] })
  expect(pages).toHaveLength(2)
  expect(pages[0]).toContain('LongTask1.')
  expect(pages[1]).toContain('LongTask90.')
  expect(pages.join('').match(/LongTask\d+\./g)).toEqual(job.highlights)
})

it('honors manual breaks between employers and within one employer', async () => {
  const pages = await printPages({
    work: [
      role('One', 1),
      { ...role('Two', 1), breakBefore: true },
      { ...role('Three', 1), name: 'Two', breakBefore: true },
    ],
  })
  expect(pages).toHaveLength(3)
  expect(pages[0]).toContain('OneTask1.')
  expect(pages[1]).toContain('TwoTask1.')
  expect(pages[2]).toContain('ThreeTask1.')
})

it('breaks between roles at one employer without splitting a short role', async () => {
  const pages = await printPages({ work: [role('First', 46), { ...role('Second', 14), name: 'First' }] })
  expect(pages).toHaveLength(2)
  expect(pages[0]).toContain('FirstTask46.')
  expect(pages[1]).toContain('SecondRole')
  expect(pages[1]).toContain('SecondTask14.')
})

it('keeps multiline bullets together across a page boundary', async () => {
  const highlights = Array.from({ length: 10 }, (_, i) =>
    Array.from({ length: 9 }, (_, line) => `Bullet${i}Line${line}`).join('  \n'),
  )
  const pages = await printPages({ work: [{ position: 'Developer', highlights }] })
  expect(pages).toHaveLength(2)
  for (const bullet of highlights) {
    const lines = bullet.split('  \n')
    expect(pages.some(page => lines.every(line => page.includes(line)))).toBe(true)
  }
})

it('shows total time at an employer separately from each role and excludes gaps', async () => {
  const pages = await printPages({
    work: [
      { name: 'Studio', position: 'Lead', startDate: '2022-01-01', endDate: '2023-01-01' },
      { name: 'Studio', position: 'Designer', startDate: '2019-01-01', endDate: '2021-01-01' },
    ],
  })
  expect(pages).toHaveLength(1)
  expect(pages[0]).toMatch(/Studio\s+3 yrs\s+Lead/)
  expect(pages[0]).toContain('Jan 2022 – Jan 2023 · 1 yr')
  expect(pages[0]).toContain('Jan 2019 – Jan 2021 · 2 yrs')
})
