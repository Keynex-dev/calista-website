import { gsap } from 'gsap'
import { $ as one, view, clamp, lerp, smooth, progress, tall } from '../lib/util.js'
import { words, rise, leave, appear, vanish } from '../lib/type.js'
import { fillRim, drawDisc } from './wheel-disc.js'

const ARRIVE = .86, GROWN = 1.66, SHRINK = 2.9, ROLL = 3.36

/**
 * A picture disc, like the ones that went into a toy viewer. It turns with the
 * scroll, can be thrown around by hand, and at the end it rolls out of the
 * picture and pulls the last page into view behind it.
 */
export default function wheel({ stage, tl, $, zero, ground }) {
  const disc = $('.disc'), rim = $('.disc__rim'), copy = $('.wheel__copy')
  const back = document.createElement('div')
  back.className = 'wheel__back'
  stage.prepend(back)
  drawDisc(disc)
  const mark = $('.disc__mark')
  const items = fillRim(rim), step = 360 / items.length
  const s = { in: 0, grow: 0, shrink: 0, roll: 0, turn: 0 }
  const hand = { turn: 0, speed: 0, held: false, last: 0, moved: 0, to: null }
  const at = {}
  let idle = 0, angle = 0, centre = { x: 0, y: 0 }

  tl.to(s, { in: 1, duration: .95, ease: 'power2.out' }, .1)
    .to(s, { grow: 1, duration: GROWN - ARRIVE - .1, ease: 'power3.inOut' }, ARRIVE + .1)
    .to(s, { turn: 1, duration: ROLL + 1 }, 0)
    .to(s, { shrink: 1, duration: ROLL - SHRINK, ease: 'power2.inOut' }, SHRINK)
    .to(s, { roll: 1, duration: .94, ease: 'power1.in' }, ROLL + .02)
  const title = words($('h2')), text = words($('p'))
  rise(tl, title, GROWN - .22, { each: .06 }); rise(tl, text, GROWN - .1, { each: .014, duration: .3 })
  appear(tl, $('.wheel__copy .btn'), GROWN + .02, { y: 30, duration: .28 }); vanish(tl, $('.wheel__copy .btn'), SHRINK - .04, { y: -20 })
  leave(tl, title, SHRINK - .08, { duration: .2 }); leave(tl, text, SHRINK - .06, { each: .004, duration: .18 })

  function layout() {
    const portrait = tall.matches
    const V = portrait ? view.h - view.safe : view.h
    at.top = V * (portrait || view.h > 480 ? .125 : .06)
    // upright: as large as the text in the middle allows
    at.r = portrait ? Math.min(Math.max(view.w * 2, V * .8), Math.max(view.w * .8, (V - at.top - copy.offsetHeight - 78) * 2)) : Math.max(view.h * 1.12, Math.min(view.w * .66, view.h * 1.2))
    at.small = Math.min(view.w * .44, view.h * .41) / at.r
    at.floor = ground()                                   // the line the disc rolls along
    at.last = Math.min(view.w * .4, view.h * .3) / at.r
    disc.style.setProperty('--r', at.r + 'px')
    stage.style.setProperty('--hub', at.top + at.r * .5 + 'px')
    frame(0, 0)
  }

  function update(t) {
    const z = zero()
    if (t > 0 && t < .95 && z.through < 1) { // at 0 it is still waiting, invisible, and can be drawn ahead of time
      const { x, y, w, h } = z, corner = Math.min(w, h)
      stage.style.clipPath = z.through ? `inset(${y - h}px ${view.w - x - w}px ${view.h - y - h}px ${x - w}px round ${corner}px)` : 'inset(50%)'
    } else stage.style.clipPath = 'none'
    copy.style.pointerEvents = t > GROWN - .1 && t < SHRINK ? 'auto' : 'none'
  }

  function frame(time, dt) {
    if (!hand.held) {
      if (hand.to !== null) hand.turn += (hand.to - hand.turn) * (1 - Math.exp(-dt * 7))
      else { hand.turn += hand.speed * dt; hand.speed *= Math.exp(-dt * 1.7) }
      idle += dt * 2.2 * (1 - s.shrink)
    }
    const big = s.grow * (1 - s.shrink)
    // size: seen whole, then as large as a room, then small enough to roll
    const size = Math.exp(lerp(lerp(Math.log(at.small * lerp(.35, 1, s.in)), 0, s.grow), Math.log(at.last), s.shrink))
    const r = at.last * at.r, y = lerp(lerp(view.h * .5, at.floor - r, s.shrink), at.top + at.r, big)
    // it backs up to the left edge, then rolls all the way across with the last page behind it
    const x = lerp(view.w / 2, 0, s.shrink) + s.roll * (view.w + r * 1.12)
    centre = { x, y }
    const rolled = (x - view.w / 2) / r * 180 / Math.PI * (s.shrink > 0 ? 1 : 0)
    angle = -150 + s.in * 120 + s.turn * -150 - idle + hand.turn + rolled
    disc.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${size})`
    mark.style.opacity = 1 - smooth(clamp(big * 2.2)) // the middle of the disc makes room for the text
    back.style.clipPath = s.roll > 0 ? `inset(0 0 0 ${x}px)` : 'none'
  }

  const angleOf = e => Math.atan2(e.clientY - centre.y, e.clientX - centre.x) * 180 / Math.PI
  disc.addEventListener('pointerdown', e => {
    if (e.button) return
    hand.held = true; hand.to = null; hand.moved = 0; hand.speed = 0; hand.last = angleOf(e); hand.time = performance.now()
  })
  addEventListener('pointermove', e => {
    if (!hand.held) return
    const now = angleOf(e), by = ((now - hand.last) % 360 + 540) % 360 - 180, ms = Math.max(1, performance.now() - hand.time)
    hand.last = now; hand.time = performance.now()
    hand.turn += by; hand.moved += Math.abs(by)
    hand.speed = lerp(hand.speed, clamp(by / ms * 1000, -420, 420), .5)
  })
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { hand.held = false })
  disc.addEventListener('click', e => { if (hand.moved > 1.2) { e.preventDefault(); e.stopPropagation() } }, true)
  disc.addEventListener('dragstart', e => e.preventDefault())
  // tabbing through the frames turns each one to the top
  items.forEach((li, i) => li.firstElementChild.addEventListener('focus', e => {
    if (!e.target.matches(':focus-visible')) return
    const off = ((angle + i * step) % 360 + 540) % 360 - 180
    hand.to = hand.turn - off
  }))

  return {
    paint: '#f0914b',
    layout, update, frame,
    stops: [GROWN + .3],
    tones: [[.62, 'ink', 'ink', 'B4 Instagram'], [ROLL + .3, 'ink', 'ink', 'B5 Visit us']],
  }
}
