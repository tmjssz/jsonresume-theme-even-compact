import { html } from '@rbardini/html'
import markdown from '../../utils/markdown.js'
import Article from '../general/article.js'
import DateTimeDuration from '../general/date-time-duration.js'
import Duration from '../general/duration.js'
import Link from '../general/link.js'
import Section from '../general/section.js'

/** @typedef {NonNullable<import('../../schema.d.ts').ResumeSchema['work']>[number]} Work */
/** @typedef {Pick<Work, 'highlights' | 'location' | 'position' | 'startDate' | 'endDate' | 'summary'> & { breakBefore?: boolean }} NestedWorkItem */
/** @typedef {Pick<Work, 'description' | 'name' | 'url'> & { items: NestedWorkItem[], breakBefore?: boolean }} NestedWork */

/**
 * @param {NestedWork} nestedWork
 * @returns {string | false}
 */
export function NestedWork({ breakBefore, description, name, url, items = [] }) {
  if (items.length === 0) return false

  const hasSingleItem = items.length === 1
  const firstItem = items[0]

  const nameLink = Link(url, name)
  const title = hasSingleItem ? firstItem.position : nameLink
  const subtitle = hasSingleItem
    ? html`
        <span>
          <strong class="discrete-link color-primary">${nameLink}</strong>
          ${description && html`<span>${nameLink && '· '}${description}</span>`}
          ${firstItem.location && html`<span>${(nameLink || description) && '· '}${firstItem.location}</span>`}
        </span>
        <div>${firstItem.startDate && DateTimeDuration(firstItem.startDate, firstItem.endDate)}</div>
      `
    : html`
        ${description && html`<div>${description}</div>`}
        ${items.some(item => item.startDate) && html`<div>${Duration(items)}</div>`}
      `

  return Article(
    title,
    subtitle,
    html`
      <div${hasSingleItem ? ' class="single"' : ''}>
        <div class="timeline">
          ${items.map(
            ({ highlights = [], location, summary, startDate, endDate, position, breakBefore }, i) => html`
              <div class="timeline-item${i > 0 && breakBefore ? ' page-break-before' : ''}">
                ${
                  !hasSingleItem &&
                  html`
                    <div>
                      <h5>${position}</h5>
                      <div class="meta">
                        ${location && html`<div>${location}</div>`}
                        ${startDate && html`<div>${DateTimeDuration(startDate, endDate)}</div>`}
                      </div>
                    </div>
                  `
                }
                ${summary && markdown(summary)}
                ${
                  highlights.length > 0 &&
                  html`
                    <ul>
                      ${highlights.map(highlight => html`<li>${markdown(highlight)}</li>`)}
                    </ul>
                  `
                }
              </div>
            `,
          )}
        </div>
      </div>
    `,
    breakBefore,
  )
}

/**
 * @param {import('../../schema.d.ts').ResumeSchema['work']} work
 * @returns {string | false}
 */
export default function Work(work = []) {
  const nestedWorks = work.reduce((acc, { description, name, url, ...rest }) => {
    const prev = acc[acc.length - 1]
    if (prev && prev.name === name && prev.description === description && prev.url === url) prev.items.push(rest)
    else acc.push({ description, name, url, items: [rest] })
    return acc
  }, /** @type {NestedWork[]} */ ([]))

  const firstItem = work[0]

  return (
    work.length > 0 &&
    Section(
      'Experience',
      'work',
      html`<div class="stack">
        ${nestedWorks.map((nestedWork, i) =>
          NestedWork({ ...nestedWork, breakBefore: i > 0 && nestedWork.items[0].breakBefore }),
        )}
      </div>`,
      !!firstItem?.breakBefore,
    )
  )
}
