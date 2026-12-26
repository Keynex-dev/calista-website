import { gsap } from 'gsap'
import { view, clamp, lerp, tall } from '../lib/util.js'
import { fit } from '../lib/type.js'

/** One T-shirt, two colours. Scroll moves the dividing line; so does your hand, until you scroll on. */
export default function split({ stage, tl, $, $$ }) {
  const sides = $$('.split__side'), line = $('.split__line'), reel = $('.split__grip svg'), men = $$('.split__man')
  const words = $$('.split__word').map(w => [...w.children])

  // Each side carries its own copy of the text, so the type changes colour exactly at the line.
  const copy = $('.split__copy'), twin = copy.cloneNode(true)
  twin.setAttribute('aria-hidden', 'true')
  twin.querySelector('h2').removeAttribute('id')
  twin.querySelectorAll('a').forEach(a => { a.tabIndex = -1 })
  sides[0].append(copy); sides[1].append(twin)
  const copies = [copy, twin]

  const s = { line: 1.02, rise: 0, copy: 0 }
  const hand = { x: .5, grip: 0, held: false }
  let x = 1, spin = 0

  tl.fromTo(words.flat(), { opacity: 0 }, { opacity: 1, duration: .4 }, .04)
    .to(s, { rise: 1, duration: .85, ease: 'power3.out' }, .3)
    .to(s, { copy: 1, duration: .4, ease: 'power3.out' }, .75)
    .to(s, { line: .5, duration: .75, ease: 'power2.inOut' }, .85)
    .to(s, { line: .36, duration: .5 }, 1.6)

  function layout() {
    const portrait = tall.matches
    for (const [old, school] of words) {
      const w = view.w * (portrait ? .94 : .965)
      const V = portrait ? view.h - view.safe : view.h, h = V * (portrait ? .2 : .425)
      for (const [el, top] of [[old, portrait ? .09 : .055], [school, portrait ? .315 : .52]]) {
        const f = fit(el, w, h, { tallest: portrait ? 1.7 : 1.35 })
        el.style.top = V * top + 'px'
        el.dataset.pull = f.pull
        el.style.transformOrigin = '50% 0'
        el.style.transform = `translateX(-50%) scaleY(${f.pull})`
      }
    }
  }

  function update() {
    const up = (1 - s.rise) * view.h
    men.forEach(m => { m.style.transform = `translate3d(0, ${up * .9}px, 0)` })
    words.forEach(pair => pair.forEach((el, i) => { el.style.transform = `translate(-50%, ${up * (i ? .5 : .25)}px) scaleY(${el.dataset.pull})` }))
    copies.forEach(c => {
      // upright: a panel in the side's own colour slides up over his trousers; wide: the text simply settles beside him
      c.style.opacity = tall.matches ? s.copy > 0 ? 1 : 0 : s.copy
      c.style.translate = `0 ${tall.matches ? (1 - s.copy) * 100 + '%' : (1 - s.copy) * 40 + 'px'}`
      c.style.pointerEvents = s.copy > .5 ? 'auto' : 'none'
    })
  }

  function frame(time, dt, velocity) {
    if (!hand.held) hand.grip = clamp(hand.grip - Math.abs(velocity) * .004) // scrolling takes the line back
    const want = lerp(s.line, hand.x, hand.grip)
    const step = (want - x) * (hand.held ? .35 : .18)
    x += step
    spin += step * view.w * .9
    sides[1].style.clipPath = `inset(0 0 0 ${clamp(x, 0, 1) * 100}%)`
    line.style.transform = `translate3d(${x * view.w}px, 0, 0)`
    line.style.visibility = x > 1.01 ? 'hidden' : 'visible'
    reel.style.rotate = spin + 'deg'
    const n = Math.round(clamp(x) * 100)
    if (line.getAttribute('aria-valuenow') !== String(n)) {
      line.setAttribute('aria-valuenow', n)
      line.setAttribute('aria-valuetext', n > 95 ? 'All orange' : n < 5 ? 'All grey' : `${n} percent orange`)
    }
  }

  const move = e => { hand.x = clamp(e.clientX / view.w, .02, .98) }
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('a, button') || s.line > 1) return
    hand.held = true; hand.grip = 1; move(e); stage.setPointerCapture(e.pointerId)
  })
  stage.addEventListener('pointermove', e => { if (hand.held) move(e) })
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, () => { hand.held = false })
  line.addEventListener('keydown', e => {
    const by = { ArrowLeft: -.05, ArrowDown: -.05, ArrowRight: .05, ArrowUp: .05 }[e.key]
    if (!by) return
    e.preventDefault()
    hand.x = clamp((hand.grip ? hand.x : x) + by, .02, .98); hand.grip = 1
  })

  const tone = [.35, 'ink', 'ink', 'A6 Old School']
  tone.links = () => x < .88 ? 'cream' : 'ink'
  return { paint: '#f0914b', layout, update, frame, stops: [1.55], tones: [tone] }
}
