import { gsap } from 'gsap'
import { fit } from '../lib/type.js'
import { $ as one, $$ as all, view, clamp, lerp, smooth, progress, finePointer, tall } from '../lib/util.js'
import { BARS } from '../gl/lens.js'

const NAMES = { white: 'White', teal: 'Teal Blue', beige: 'Beige', black: 'Black' }
const POSES = ['front', 'side', 'back', 'side'] // the fourth quarter is the side view, mirrored

/**
 * 1-9-9-0. Four columns, four colours of the same polo, same man, same spot.
 * Scrolling opens the columns one after another and turns him around.
 * Pointing at a column opens it; a click or a sideways drag turns him by hand.
 */
export default function polo({ stage, tl, $$ }) {
  const cols = $$('.pcol').map((el, i) => {
    // everything inside a column hangs in one layer, so it can move against the column edge
    const inner = document.createElement('div'); inner.className = 'pcol__inner'
    const button = one('.pcol__btn', el), man = one('.pcol__man', el)
    inner.append(one('.pcol__digit', el), man)
    const info = document.createElement('div'); info.className = 'pcol__info'
    info.innerHTML = `<b>${NAMES[el.dataset.colour]}</b><span>LKR 6,190</span><a href="https://calistaclothing.com/products/mens-polo-1990" data-open="polo" data-colour="${el.dataset.colour}">See the polo</a>`
    const ring = document.createElement('div'); ring.className = 'pcol__ring'; ring.setAttribute('aria-hidden', 'true')
    ring.innerHTML = `<span>${finePointer.matches ? 'Drag to turn' : 'Tap to turn'}</span><i><u></u><u></u><u></u><u></u></i>`
    one('.pcol__name', el)?.remove()
    el.prepend(inner); el.append(info, ring)
    return { el, inner, button, man, info, ring, digit: one('.pcol__digit', el), dots: all('u', ring), poses: Object.fromEntries(all('img', man).map(m => [m.dataset.pose, m])), turn: 0, hand: 0, pose: -1, size: 1 }
  })
  const grid = cols[0].el.parentElement
  const s = { rise: 0, open: 0, tour: 0, bars: 0, fall: 0 }
  let pointed = -1, held = null

  tl.to(s, { rise: 1, duration: .95, ease: 'power3.inOut' }, .05)
    .to(s, { open: 1, duration: .35, ease: 'power2.inOut' }, 1.15)
    .to(s, { tour: 4, duration: 3.1 }, 1.25)
    .to(s, { open: 0, duration: .35, ease: 'power2.inOut' }, 4.2)
    .to(s, { fall: 1, duration: .6, ease: 'power2.in' }, 4.28)
    .to(s, { bars: 1, duration: .5, ease: 'power2.inOut' }, 4.35)

  function layout() {
    // the digits stand behind him, wide enough to read around his head
    const portrait = tall.matches
    cols.forEach(c => {
      const f = fit(c.digit, view.w * (portrait ? .62 : c.digit.textContent === '1' ? .17 : .228), portrait ? (view.h - view.safe) * .25 : view.h * .37, { tallest: 1.6 })
      c.digit.style.transformOrigin = '50% 0'
      c.digit.style.transform = `translateX(-50%) scaleY(${f.pull})`
    })
    frame(0, 0, 0)
  }

  function setPose(c) {
    const quarter = ((Math.round(c.turn) % 4) + 4) % 4
    if (quarter === c.pose) return
    const first = c.pose < 0
    c.pose = quarter
    for (const img of Object.values(c.poses)) img.classList.toggle('is-on', img === c.poses[POSES[quarter]])
    c.dots.forEach((d, i) => d.classList.toggle('is-on', i === quarter))
    const mirror = quarter === 3 ? -1 : 1
    if (first) return gsap.set(c.man, { scaleX: mirror })
    gsap.fromTo(c.man, { scaleX: mirror * .8 }, { scaleX: mirror, duration: .5, ease: 'expo.out', overwrite: true })
  }

  function frame(time, dt, velocity) {
    if (!held && Math.abs(velocity) > 6) pointed = -1
    const now = clamp(Math.floor(s.tour), 0, 3), wide = tall.matches ? 7.5 : 4.6
    const open = pointed >= 0 && s.open > .5 ? pointed : now
    let total = 0
    cols.forEach((c, i) => {
      const want = 1 + s.open * (i === open ? wide - 1 : 0)
      c.size += (want - c.size) * (1 - Math.exp(-dt * 7.5))
      total += c.size
    })
    // the bars end up exactly where the printed label has them, so the 3D cassette can take over unnoticed
    const bar = Math.max(view.w, view.h * BARS) / 4
    const parked = s.rise === 0 // before their cue the columns stand ready, invisible, so the browser can draw them ahead of time
    grid.style.opacity = parked ? .001 : 1
    let edge = 0
    cols.forEach((c, i) => {
      const w = c.size / total * view.w
      const left = lerp(edge, view.w / 2 + (i - 2) * bar, s.bars), right = lerp(edge + w, view.w / 2 + (i - 1) * bar, s.bars)
      edge += w
      const dir = i % 2 ? -1 : 1, away = parked ? 0 : (1 - s.rise) * view.h * 1.02 * dir * (1 + (i === 1 || i === 2 ? .12 : 0))
      c.el.style.width = right - left + 1 + 'px'
      c.el.style.transform = `translate3d(${left}px, ${away}px, 0)`
      c.inner.style.transform = `translate3d(0, ${-away * .55}px, 0)`
      const drop = s.fall * view.h
      c.man.style.translate = `0 ${drop * (1.02 + i * .05)}px`
      c.digit.style.translate = `0 ${-drop * (.86 + (3 - i) * .04)}px`
      const openness = clamp((c.size - 1) / (wide - 1)) * (1 - progress(0, .35, s.fall))
      c.info.style.opacity = c.ring.style.opacity = smooth(progress(.72, 1, openness))
      c.el.classList.toggle('is-open', openness > .8)
      // scrolling gives him three quarter turns while his column is open
      const tour = clamp(s.tour - i, 0, 1)
      c.turn = progress(.28, .74, tour) * 2.4 + progress(.8, 1, tour) * 1.6 + c.hand // and faces you again before it closes
      setPose(c)
    })
  }

  cols.forEach((c, i) => {
    if (finePointer.matches) c.el.addEventListener('pointerenter', () => { if (!held) pointed = i })
    c.button.addEventListener('focus', () => { if (c.button.matches(':focus-visible')) pointed = i })
    c.button.addEventListener('pointerdown', e => { held = { c, x: e.clientX, from: c.hand, moved: false }; pointed = i; c.button.setPointerCapture(e.pointerId) })
    c.button.addEventListener('pointermove', e => {
      if (held?.c !== c) return
      const by = (e.clientX - held.x) / 90
      if (Math.abs(by) > .12) held.moved = true
      if (held.moved) c.hand = held.from + by
    })
    const release = () => { if (held?.c === c) { c.hand = Math.round(c.turn) - (c.turn - c.hand); setTimeout(() => { held = null }) } }
    c.button.addEventListener('pointerup', release)
    c.button.addEventListener('pointercancel', release)
    c.button.addEventListener('click', () => { if (!held?.moved) { pointed = i; c.hand += 1 } })
  })
  stage.addEventListener('pointerleave', () => { if (!held) pointed = -1 })

  return {
    paint: '#f4eadd',
    layout, frame,
    stops: [0, 1, 2, 3].map(i => 1.25 + (i + .5) * 3.1 / 4),
    tones: tall.matches ? [[.62, 'ink', 'ink', 'A7 Polo 1990', 'ink'], [3.62, 'ink', 'cream', 'A7 Polo 1990', 'cream'], [4.36, 'off', 'off', 'A7 Polo 1990']] : [[.62, 'ink', 'cream', 'A7 Polo 1990', 'cream'], [1.32, 'ink', 'ink', 'A7 Polo 1990', 'cream'], [2.05, 'ink', 'cream', 'A7 Polo 1990', 'cream'], [4.55, 'ink', 'ink', 'A7 Polo 1990', 'cream'], [4.86, 'off', 'off', 'A7 Polo 1990']],
  }
}
