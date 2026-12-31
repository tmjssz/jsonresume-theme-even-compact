import icons from '../../utils/icons.js'

/**
 * @param {string} name
 * @returns {string}
 */
export default function Icon(name) {
  const key = name.toLowerCase()
  if (!Object.hasOwn(icons, key)) return ''

  const [width, path] = icons[key]
  // The font's y axis points up, from 64 below the baseline to 448 above it.
  return `<svg class="icon" viewBox="0 -448 ${width} 512" aria-hidden="true"><path transform="scale(1 -1)" d="${path}" /></svg>`
}
