import seniorEngineer from '@jsonresume/schema/examples/senior-engineer.resume.json' with { type: 'json' }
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

async function printPages(resume, { timezoneId = 'UTC', now } = {}) {
  const page = await browser.newPage({ offline: true, timezoneId })
  try {
    if (now) await page.clock.setFixedTime(new Date(now))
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

it('can break after a section that ends with an entry without a body', async () => {
  const pages = await printPages(seniorEngineer)
  expect(pages).toHaveLength(2)
  expect(pages[0]).toContain('Experience')
  expect(pages[0]).toContain('Education')
  expect(pages[0]).not.toContain('Projects')
  expect(pages[1]).toContain('Projects')
  expect(pages[1]).toContain('raft-lab')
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

it.each(['UTC', 'America/Los_Angeles', 'Europe/Berlin'])(
  'excludes gaps and shows the same employer and role durations in %s',
  async timezoneId => {
    const pages = await printPages(
      {
        work: [
          { name: 'Studio', position: 'Lead', startDate: '2022-01-01', endDate: '2023-01-01' },
          { name: 'Studio', position: 'Designer', startDate: '2019-01-01', endDate: '2021-01-01' },
        ],
      },
      { timezoneId },
    )
    expect(pages).toHaveLength(1)
    expect(pages[0]).toMatch(/Studio\s+3 yrs\s+Lead/)
    expect(pages[0]).toContain('Jan 2022 – Jan 2023 · 1 yr')
    expect(pages[0]).toContain('Jan 2019 – Jan 2021 · 2 yrs')
  },
)

it('counts a nested role only once in the employer total', async () => {
  const [page] = await printPages({
    work: [
      { name: 'Studio', position: 'Lead', startDate: '2022-01-01', endDate: '2023-01-01' },
      { name: 'Studio', position: 'Designer', startDate: '2021-01-01', endDate: '2023-01-01' },
    ],
  })
  expect(page).toMatch(/Studio\s+2 yrs\s+Lead/)
  expect(page).toContain('Jan 2022 – Jan 2023 · 1 yr')
  expect(page).toContain('Jan 2021 – Jan 2023 · 2 yrs')
})

it('merges partially overlapping roles in any order, including an ongoing role', async () => {
  const [page] = await printPages(
    {
      work: [
        { name: 'Studio', position: 'Senior', startDate: '2022-06-01', endDate: '2023-09-01' },
        { name: 'Studio', position: 'Lead', startDate: '2023-07-01' },
        { name: 'Studio', position: 'Designer', startDate: '2021-01-01', endDate: '2022-07-01' },
      ],
    },
    { now: '2024-01-01T00:00:00Z' },
  )
  expect(page).toMatch(/Studio\s+3 yrs\s+Senior/)
  expect(page).toContain('Jul 2023 – Present · 6 mos')
})

it('uses calendar months for short months and leap years', async () => {
  const [page] = await printPages({
    work: [
      { name: 'Studio', position: 'Designer', startDate: '2024-02-01', endDate: '2024-03-01' },
      { name: 'Lab', position: 'Lead', startDate: '2020-02-29', endDate: '2021-02-28' },
    ],
  })
  expect(page).toContain('Feb 2024 – Mar 2024 · 1 mo')
  expect(page).toContain('Feb 2020 – Feb 2021 · 1 yr')
})

it('combines partial months across gaps while leaving short roles in days', async () => {
  const [page] = await printPages({
    work: [
      { name: 'Studio', position: 'Lead', startDate: '2024-06-01', endDate: '2024-06-15' },
      { name: 'Studio', position: 'Designer', startDate: '2024-04-01', endDate: '2024-04-15' },
    ],
  })
  expect(page).toMatch(/Studio\s+1 mo\s+Lead/)
  expect(page).toContain('Jun 2024 – Jun 2024 · 15 days')
  expect(page).toContain('Apr 2024 – Apr 2024 · 15 days')
})

it('does not lose a month to rounding when partial months add up exactly', async () => {
  const [page] = await printPages({
    work: [
      { name: 'Studio', position: 'Lead', startDate: '2022-01-01', endDate: '2022-01-05' },
      { name: 'Studio', position: 'Senior', startDate: '2021-01-01', endDate: '2021-01-25' },
      { name: 'Studio', position: 'Designer', startDate: '2020-01-01', endDate: '2020-01-01' },
    ],
  })
  expect(page).toMatch(/Studio\s+1 mo\s+Lead/)
})

it.each(['UTC', 'America/Los_Angeles', 'Europe/Berlin'])(
  'counts the end date as a worked day in %s',
  async timezoneId => {
    const [page] = await printPages(
      {
        work: [
          { name: 'Studio', position: 'Lead', startDate: '2024-10-01', endDate: '2026-01-31' },
          { name: 'Lab', position: 'Senior', startDate: '2019-09-01', endDate: '2023-05-31' },
          { name: 'Agency', position: 'Designer', startDate: '2018-01-01', endDate: '2018-12-31' },
          { name: 'Shop', position: 'Assistant', startDate: '2017-05-10', endDate: '2017-05-11' },
        ],
      },
      { timezoneId },
    )
    expect(page).toContain('Oct 2024 – Jan 2026 · 1 yr 4 mos')
    expect(page).toContain('Sep 2019 – May 2023 · 3 yrs 9 mos')
    expect(page).toMatch(/Jan 2018 – Dec 2018 · 1 yr$/m)
    expect(page).toContain('May 2017 – May 2017 · 2 days')
  },
)

it('leaves no gap between a role and the next one starting the day after', async () => {
  const [page] = await printPages(
    {
      work: [
        { name: 'Studio', position: 'Lead', startDate: '2024-01-16' },
        { name: 'Studio', position: 'Designer', startDate: '2023-01-16', endDate: '2024-01-15' },
      ],
    },
    { now: '2024-07-16T12:00:00Z' },
  )
  expect(page).toMatch(/Studio\s+1 yr 6 mos\s+Lead/)
  expect(page).toContain('Jan 2024 – Present · 6 mos')
  expect(page).toMatch(/Jan 2023 – Jan 2024 · 1 yr$/m)
})
