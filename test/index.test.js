import { HtmlValidate } from 'html-validate'
import { expect, it } from 'vitest'

import sampleResume from '@jsonresume/schema/sample.resume.json' with { type: 'json' }
import { render } from '../index.js'

const resume = {
  ...sampleResume,
  meta: {
    ...sampleResume.meta,
    themeOptions: {
      colors: {
        background: ['lightgray', 'darkgray'],
      },
    },
  },
  basics: {
    ...sampleResume.basics,
    image: 'image.jpg',
  },
}

it('renders a resume', () => {
  expect(render(resume).replace(/[ \t]+$/gm, '')).toMatchSnapshot()
})

it('renders valid HTML', async () => {
  const htmlvalidate = new HtmlValidate({
    extends: ['html-validate:recommended', 'html-validate:prettier'],
    rules: {
      'no-inline-style': 'off',
      'no-trailing-whitespace': 'off',
      'tel-non-breaking': 'off',
    },
  })

  const {
    results: [{ messages } = {}],
  } = await htmlvalidate.validateString(render(resume))

  expect(messages).toBeUndefined()
})

it('renders entries that only have a title or subtitle', () => {
  const html = render({
    awards: [{ title: 'Best Paper' }],
    certificates: [{ name: 'CKA', issuer: 'CNCF', date: '2021-01-01' }, { name: 'CKAD' }],
    publications: [{ name: 'Compression' }],
  })
  const body = html.slice(html.indexOf('<body>'))
  for (const text of ['Best Paper', 'CKA', 'CNCF', 'Jan 2021', 'CKAD', 'Compression']) expect(body).toContain(text)
  expect(body).not.toMatch(/false|undefined/)
})

it('draws icons without loading an icon font', () => {
  const html = render({
    basics: {
      email: 'a@example.com',
      profiles: ['GitHub', 'LinkedIn', 'Unknown', 'constructor'].map(network => ({ network, username: network })),
    },
  })
  expect(html.match(/<svg class="icon"/g)).toHaveLength(3)
  expect(html).not.toContain('cdnjs.cloudflare.com')
})
