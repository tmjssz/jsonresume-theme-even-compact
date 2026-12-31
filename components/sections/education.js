import { html } from '@rbardini/html'
import markdown from '../../utils/markdown.js'
import Article from '../general/article.js'
import DateTimeDuration from '../general/date-time-duration.js'
import Link from '../general/link.js'
import Section from '../general/section.js'

/**
 * @param {import('../../schema.d.ts').ResumeSchema['education']} education
 * @returns {string | false}
 */
export default function Education(education = []) {
  const firstItem = education[0]
  return (
    education.length > 0 &&
    Section(
      'Education',
      'education',
      html`
        <div class="stack">
          ${education.map(({ area, courses = [], institution, startDate, endDate, studyType, url, breakBefore }, i) =>
            Article(
              Link(url, institution),
              html`<div>${[studyType, area && html`<strong>${area}</strong>`].filter(Boolean).join(' in ')}</div>
                ${startDate && html`<div>${DateTimeDuration(startDate, endDate)}</div>`}`,
              html`
                ${
                  courses.length > 0 &&
                  html`
                    <ul>
                      ${courses.map(course => html`<li>${markdown(course)}</li>`)}
                    </ul>
                  `
                }
              `,
              !!breakBefore && i > 0,
            ),
          )}
        </div>
      `,
      !!firstItem?.breakBefore,
    )
  )
}
