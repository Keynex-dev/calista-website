import { asset } from '../lib/util.js'
import { posts } from '../data/posts.js'

/** One picture window per post. Used by the plain page as well, where they are simply a row. */
export function fillRim(rim) {
  const items = posts.map((post, i) => {
    const li = document.createElement('li')
    li.style.setProperty('--turn', i * 360 / posts.length + 'deg')
    li.innerHTML = `<a href="${post.url}" target="_blank" rel="noopener" data-cursor="Open"><img src="${asset(post.img)}" width="480" height="600" alt="${post.alt}" loading="lazy" decoding="async"></a>`
    return li
  })
  rim.append(...items)
  return items
}

/** The card itself: a round sheet with a notched edge, slots between the windows, and a printed rim. */
export function drawDisc(disc) {
  const n = posts.length, at = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)]
  const f = x => x.toFixed(2)
  let edge = ''
  for (let i = 0; i < n; i++) { // half-round notches in the rim, halfway between two windows
    const a = (i + .5) * 360 / n, [x0, y0] = at(500, a - 1.5), [x1, y1] = at(500, a + 1.5)
    edge += `${i ? 'A500 500 0 0 1 ' : 'M'}${f(x0)} ${f(y0)}A13.1 13.1 0 0 0 ${f(x1)} ${f(y1)}`
  }
  edge += `A500 500 0 0 1 ${at(500, .5 * 360 / n - 1.5).map(f).join(' ')}Z`
  let slots = ''
  for (let i = 0; i < n; i++) {
    const a = (i + .5) * 360 / n, w = 3.2, corners = [[262, -w], [262, w], [284, w], [284, -w]].map(([r, o]) => { const [x, y] = at(r, a); const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `${f(x + o * c)} ${f(y + o * s)}` })
    slots += `M${corners.join('L')}Z`
  }
  const line = "CALISTA   90's Babies   Colombo   "
  disc.insertAdjacentHTML('afterbegin', `
    <svg class="disc__card" viewBox="-500 -500 1000 1000" aria-hidden="true">
      <path class="disc__paper" fill-rule="evenodd" d="${edge}${slots}M0-14.3L-23.2 0 0 14.3 23.2 0Z"/>
      <path class="disc__mark" transform="scale(1.4)" fill-rule="evenodd" d="M0-54.6 56.4-23 75.4-33.5V-45.6H114V-10.9L95.8 0 114 10.9V45.6H75.4V33.5L56.4 23 0 54.6-56.4 23-75.4 33.5V45.6H-114V10.9L-95.8 0-114-10.9V-45.6H-75.4V-33.5L-56.4-23ZM0-10.2-16.6 0 0 10.2 16.6 0Z"/>
      <path id="disc-rim" fill="none" d="M0 469A469 469 0 1 1 .01 469"/>
      <text class="disc__print"><textPath href="#disc-rim" textLength="${f(2 * Math.PI * 469 - 6)}">${line.repeat(5).trimEnd()}   </textPath></text>
    </svg>`)
}
