import { gsap } from 'gsap'
import { view, clamp, lerp, smooth, progress, tall } from '../lib/util.js'
import { chars, fit } from '../lib/type.js'

const NAMES = ['Packman', 'Daily Culture', 'Cassette Culture', "Based 90's", 'Barrel Look', 'Old School']

/**
 * Side A. The tape has just gone taut: the studio is exposed along it like a
 * strip of film, then opens up to full height. The camera then tracks past six
 * groups standing on one floor and ends by walking into an orange T-shirt.
 */
export default function lineup({ stage, tl, $, $$, span, band = () => .16 }) {
  const set = $('.set'), track = $('.set__track'), floor = $('.set__floor'), flood = $('.lineup__flood')
  const stations = $$('.station'), captions = $$('.cap'), passes = $$('.pass')
  const names = $$('.name').map(el => ({ el, letters: chars(el) }))
  const from = .85, to = span - 1.85, last = stations.length - 1, lead = .42
  const s = { wipe: 0, open: 0, go: -lead, push: 0 }
  const at = {}

  tl.to(s, { wipe: 1, duration: .42, ease: 'power2.inOut' }, .2)
    .to(s, { open: 1, duration: .46, ease: 'power3.inOut' }, .56)
    .to(s, { go: last, duration: to - from }, from)
    .to(s, { push: 1, duration: .75, ease: 'power1.in' }, to + .1) // all orange exactly when the next scene starts

  // linger at every group, hurry in between
  const linger = go => { const i = Math.floor(go), f = go - i; return i + lerp(f, smooth(smooth(f)), .62) }

  function layout() {
    at.step = tall.matches ? view.w * 1.28 : Math.max(view.w * .93, view.h * 1.32)
    at.widths = stations.map(st => st.offsetWidth)
    // upright screens: everybody in the middle, except the first photo, which is cropped on the right and so runs off that
    // edge, by the twentieth of its width that the mask in lineup.css softens
    const hug = Math.max(0, (view.w - at.widths[0]) / 2 + at.widths[0] * .05)
    const aside = i => tall.matches ? (i ? 0 : hug) : [.05, .03, -.07, -.08, -.06, -.06][i] * view.w
    stations.forEach((st, i) => { st.style.left = view.w / 2 + i * at.step - at.widths[i] / 2 + aside(i) + 'px' })
    stations[0].style.setProperty('--aside', hug + 'px')
    at.edge = view.w / 2 + hug + at.widths[0] / 2
    names.forEach(n => {
      fit(n.el, view.w * (tall.matches ? .955 : .97), tall.matches ? (view.h - view.safe) * .24 : view.h * .42, { tallest: tall.matches ? 2.7 : 1.3 })
      n.pull = n.el.style.transform === 'none' ? '' : n.el.style.transform
      n.width = n.el.offsetWidth
    })
    at.tile = (view.h - $('.set__wall').offsetHeight) * 2400 / 361
    floor.style.width = view.w + at.tile + 'px'
    at.pass = passes.map(p => p.offsetWidth)
    const orange = stations[last]
    at.chest = { x: orange.offsetLeft + orange.offsetWidth * .385, y: orange.offsetTop + orange.offsetHeight * .395 }
  }

  function update() {
    const b = band() * view.h
    const gap = (view.h - b) / 2 * (1 - s.open)
    stage.style.clipPath = s.open === 1 ? 'none' : `inset(${gap}px ${(1 - s.wipe) * 100}% ${gap}px 0)`

    const go = linger(s.go), X = go * at.step
    track.style.transform = `translate3d(${-X}px, 0, 0)`
    floor.style.transform = `translate3d(${-(((X % at.tile) + at.tile) % at.tile)}px, 0, 0)`
    // the wall works like a giant tape counter: one name rolls away while the next one rolls in
    names.forEach((n, i) => {
      const d = i - go, near = Math.abs(d) < .9
      n.el.style.visibility = near ? 'visible' : 'hidden'
      if (!near) return
      n.el.style.transform = `translate3d(${view.w / 2 - n.width / 2 + d * view.w * .16}px, 0, 0) ${n.pull}`
      n.letters.forEach((l, k) => {
        const late = k / (n.letters.length - 1) * .24
        const roll = d > 0 ? smooth(progress(.22 + late, .5 + late, d)) : -smooth(progress(.46 - late, .74 - late, -d))
        l.style.transform = `translateY(${roll * 106}%)`
      })
    })
    captions.forEach((c, i) => {
      const off = i - go, there = 1 - smooth(progress(.2, .5, Math.abs(off)))
      c.style.opacity = there * (1 - clamp(s.push * 5))
      // next to the photo it runs a little ahead of it; below the photo it almost stands still, so it can be read
      c.style.translate = `${off * (tall.matches ? at.step * -.9 : view.w * .1)}px 0`
      c.style.pointerEvents = there > .5 ? 'auto' : 'none'
    })
    passes.forEach((p, i) => {
      const d = [.5, 3.5][i] - go, w = at.pass[i]
      let x = view.w / 2 - w / 2 + d * at.step * 2.1, seen = Math.abs(d) < .8
      if (tall.matches && !i) {
        // on upright screens he also hides where the first photo is cut off: he steps in front of that edge as soon as it moves, and they leave together
        x = at.edge - .235 * w - s.go * (view.w * .92 + .535 * w) / .677
        seen = s.go > 0 && s.go < .8
      }
      p.style.visibility = seen ? 'visible' : 'hidden'
      p.style.transform = `translate3d(${x}px, 0, 0)`
    })

    // walk into the T-shirt until there is nothing but orange
    const S = Math.exp(s.push * Math.log(13)), cx = at.chest.x - X, k = smooth(clamp(s.push * 1.5))
    const x = lerp(cx, view.w / 2, k), y = lerp(at.chest.y, view.h / 2, k), orange = progress(3.6, 7.5, S)
    // Behind solid orange the set goes back to its normal size. Otherwise, scrolling back up, the browser
    // would paint it for the first time at 13 times the size and keep all of that in memory.
    set.style.transform = s.push && orange < 1 ? `translate(${x - cx * S}px, ${y - at.chest.y * S}px) scale(${S})` : 'none'
    flood.style.opacity = orange
  }

  const time = i => from + (i + lead) / (last + lead) * (to - from)
  return {
    paint: '#cdb4a3',
    layout, update,
    stops: stations.map((_, i) => time(i)),
    tones: [[.62, 'ink', 'ink', 'A1 Packman'], ...NAMES.slice(1).map((n, i) => [time(i + .55), 'ink', 'ink', `A${i + 2} ${n}`])],
  }
}
