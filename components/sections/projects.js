import { html } from '@rbardini/html'
import markdown from '../../utils/markdown.js'
import Article from '../general/article.js'
import DateTimeDuration from '../general/date-time-duration.js'
import Link from '../general/link.js'
import Section from '../general/section.js'

/**
 * @param {string[]} roles
 * @returns {string}
 */
const formatRoles = roles => (Intl.ListFormat ? new Intl.ListFormat('en').format(roles) : roles.join(', '))

/**
 * @param {import('../../schema.d.ts').ResumeSchema['projects']} projects
 * @returns {string | false}
 */
export default function Projects(projects = []) {
  const firstItem = projects[0]
  return (
    projects.length > 0 &&
    Section(
      'Projects',
      'projects',
      html` <div class="stack">
        ${projects.map(
          (
            {
              breakBefore,
              description,
              entity,
              highlights = [],
              keywords = [],
              name,
              startDate,
              endDate,
              roles = [],
              type,
              url,
            },
            i,
          ) =>
            Article(
              Link(url, name),
              html`<div>
                  ${roles.length > 0 && html`<strong>${formatRoles(roles)}</strong>`}
                  ${entity && html`at <strong>${entity}</strong>`}
                </div>
                ${startDate && html`<div>${DateTimeDuration(startDate, endDate)}</div>`}
                ${type && html`<div>${type}</div>`}`,
              html`
                ${description && markdown(description)}
                ${
                  highlights.length > 0 &&
                  html`
                    <ul>
                      ${highlights.map(highlight => html`<li>${markdown(highlight)}</li>`)}
                    </ul>
                  `
                }
                ${
                  keywords.length > 0 &&
                  html`
                    <ul class="tag-list">
                      ${keywords.map(keyword => html`<li>${keyword}</li>`)}
                    </ul>
                  `
                }
              `,
              !!breakBefore && i > 0,
            ),
        )}
      </div>`,
      !!firstItem?.breakBefore,
    )
  )
}
