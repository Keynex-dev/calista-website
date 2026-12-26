import { gsap } from 'gsap'
import { view, lerp, smooth, tall, asset } from '../lib/util.js'
import { loadGL, LENS, BARS, STILL } from '../gl/lens.js'

/* Where things are printed on the labels, in millimetres from the middle of the cassette. */
const BAR = { x: 31.4, y: 19.4, h: 12 }, PIC = { x: 30.8, y: 19.4, h: 12 }, LABEL_Z = 4.72

/**
 * The camera starts so close to the label that its colour bars are the polo columns.
 * It backs away, the cassette is turned over, and it moves in again on the
 * film still printed on side B until that still is the page.
 */
export default function flip({ stage, tl, $ }) {
  const box = $('.gl'), a = $('.flip__word--a'), b = $('.flip__word--b')
  const s = { back: 0, turn: 0, close: 0 }
  let gl = null, card = null, angle = 0

  tl.to(s, { back: 1, duration: 1.05, ease: 'power2.inOut' }, .06)
    .to(s, { turn: 1, duration: .95, ease: 'power2.inOut' }, 1.02)
    .to(s, { close: 1, duration: 1.12, ease: 'power2.inOut' }, 1.98)
    .fromTo(stage, { backgroundColor: '#ecd9ca' }, { backgroundColor: '#9aa9ac', duration: .7 }, 1.12)
    .fromTo(a, { xPercent: -36, yPercent: -50 }, { xPercent: -168, yPercent: -50, duration: 1.5, ease: 'power1.in' }, .3)
    .fromTo(b, { xPercent: 40, yPercent: -50 }, { xPercent: -56, yPercent: -50, duration: 1.7, ease: 'power1.out' }, 1.1)

  // distance at which a printed block fills the whole stage
  const cover = (h, ratio) => Math.min(h / LENS, h * ratio / (LENS * view.w / view.h)) + LABEL_Z

  /** Without WebGL the same trick is done with paper: the bars shrink to a card, and the film is on its back. */
  function makeCard() {
    card = document.createElement('div')
    card.className = 'flip__card'
    card.innerHTML = `<div><i></i><i></i><i></i><i></i></div><div>${['a', 'b', 'c'].map(k => `<img src="${asset(`img/film/${k}.avif`)}" alt="">`).join('')}</div>`
    box.replaceWith(card)
  }
  function turnCard(time) {
    const closing = s.close > 0, ratio = closing ? STILL : BARS, p = closing ? 1 - s.close : s.back
    const full = Math.max(view.h, view.w / ratio), small = Math.min(view.w * .8 / ratio, view.h * .5)
    const h = Math.exp(lerp(Math.log(full), Math.log(small), p)), float = smooth(p)
    card.style.width = h * ratio + 'px'; card.style.height = h + 'px'
    card.style.transform = `translate(-50%, -50%) rotateY(${s.turn * 180 + Math.sin(time * .5) * 3 * float}deg) rotateX(${Math.sin(s.turn * Math.PI) * 14}deg)`
  }

  function frame(time, dt, velocity) {
    if (card) return turnCard(time)
    if (!gl) return
    angle += dt * .8 + velocity * .012
    const portrait = tall.matches
    const wide = Math.min(view.w * (portrait ? .88 : .6), view.h * .66 * 100.4 / 63.8)
    const far = view.h / (LENS * wide / 100.4)
    const nearA = cover(BAR.h, BARS), nearB = cover(PIC.h, STILL)
    const closing = s.close > 0
    const near = closing ? nearB : nearA, p = closing ? 1 - s.close : s.back
    const z = Math.exp(lerp(Math.log(near), Math.log(far), p))
    const off = (far - z) / (far - near) // straight line from the print to the middle
    const spot = closing ? PIC : BAR
    const float = smooth(p)
    gl.flip({
      z, x: -spot.x * off, y: -spot.y * off + Math.sin(time * .9) * .5 * float,
      turn: s.turn * Math.PI + Math.sin(time * .5) * .05 * float * (1 - Math.abs(s.turn * 2 - 1) * .2),
      lean: Math.sin(s.turn * Math.PI) * -.32 + Math.sin(time * .7) * .03 * float,
      roll: Math.sin(s.turn * Math.PI) * .16 - .04 * float,
      angle, played: lerp(.32, .55, s.turn),
    })
  }

  return {
    frame,
    prepare: async () => { gl = await loadGL(); if (!gl) return makeCard(); if (stage.classList.contains('is-live')) gl.mount(box) },
    toggle(live) { if (live && gl) { gl.mount(box); frame(0, 0, 0) } },
    tones: [[0, 'off', 'off', 'Side A'], [.55, 'ink', 'ink', 'Side A'], [1.5, 'ink', 'ink', 'Side B'], [2.5, 'off', 'off', 'Side B']],
  }
}
