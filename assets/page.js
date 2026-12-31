const pluralize = (num, str) => `${num} ${num === 1 ? str : str.concat('s')}`

const DAY = 86400000

function mergedPeriods(dates) {
  const values = dates.split('|')
  const today = new Date().setUTCHours(0, 0, 0, 0)
  const periods = []
  for (let i = 0; i < values.length; i += 2) {
    const start = Date.parse(values[i])
    // The end date is the last day worked, so the period runs until the day after.
    const end = values[i + 1] ? Date.parse(values[i + 1]) + DAY : today
    if (start < end) periods.push({ start, end })
  }

  periods.sort((a, b) => a.start - b.start)
  const merged = []
  for (const period of periods) {
    const last = merged.at(-1)
    if (last && period.start <= last.end) last.end = Math.max(last.end, period.end)
    else merged.push(period)
  }
  return merged
}

function calendarMonths({ start, end }) {
  const from = new Date(start)
  const to = new Date(end)
  const year = from.getUTCFullYear()
  const month = from.getUTCMonth()

  // Clamp monthly anniversaries to the last day of shorter months.
  const anniversary = offset => {
    const lastDay = new Date(Date.UTC(year, month + offset + 1, 0)).getUTCDate()
    return Date.UTC(year, month + offset, Math.min(from.getUTCDate(), lastDay))
  }

  let months = (to.getUTCFullYear() - year) * 12 + to.getUTCMonth() - month
  if (anniversary(months) > end) months--

  // Keep partial months until all non-overlapping periods have been added.
  const previous = anniversary(months)
  return months + (end - previous) / (anniversary(months + 1) - previous)
}

class TimeDuration extends HTMLElement {
  connectedCallback() {
    const dates = this.getAttribute('dates')
    if (!dates) return this.remove()

    const periods = mergedPeriods(dates)
    // Partial months can add up to just under a whole month in floating point.
    const totalMonths = Math.floor(periods.reduce((sum, period) => sum + calendarMonths(period), 0) + 1e-6)
    const years = Math.floor(totalMonths / 12)
    const months = totalMonths % 12
    const days = Math.floor(periods.reduce((sum, { start, end }) => sum + (end - start), 0) / DAY)

    const segments = [
      years && pluralize(years, 'yr'),
      months && pluralize(months, 'mo'),
      days && !years && !months && pluralize(days, 'day'),
    ].filter(Boolean)
    if (!segments.length) return this.remove()

    this.textContent = segments.join(' ')
  }
}

customElements.define('time-duration', TimeDuration)
