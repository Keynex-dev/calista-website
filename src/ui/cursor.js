import { gsap } from 'gsap'
import { $, root, finePointer } from '../lib/util.js'
import { lenis } from '../lib/scroll.js'

/** A loose tape reel that trails the pointer, and turns into a label over things that can be opened, dragged or turned. */
export function initCursor() {
  if (!finePointer.matches) return
  root.classList.add('has-cursor')
  const el = $('.cursor'), label = $('.cursor__label'), reel = $('.cursor svg')
  const x = gsap.quickTo(el, 'x', { duration: .42, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: .42, ease: 'power3' })
  let px = -1, py = -1, spin = 0, wait = 0, seen = false

  function look(target) {
    const text = target?.closest?.('[data-cursor]')?.dataset.cursor
    if (text) {
      label.textContent = text
      el.classList.toggle('on-orange', !!target.closest('.split, .wheel'))
    }
    el.classList.toggle('has-label', !!text)
    el.classList.toggle('on-link', !text && !!target?.closest?.('a, button'))
  }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    if (!seen) { seen = true; gsap.set(el, { x: e.clientX, y: e.clientY }); el.classList.add('is-on') }
    spin += Math.hypot(e.clientX - px, e.clientY - py) * .6
    px = e.clientX; py = e.clientY
    x(px); y(py); look(e.target)
  }, { passive: true })
  root.addEventListener('pointerleave', () => { seen = false; el.classList.remove('is-on', 'has-label') })
  addEventListener('pointerdown', () => el.classList.add('is-down'))
  addEventListener('pointerup', () => el.classList.remove('is-down'))
  gsap.ticker.add((time, delta) => {
    spin += lenis.velocity * .5
    reel.style.rotate = spin + 'deg'
    // the page also moves under a still pointer
    if (seen && Math.abs(lenis.velocity) > .2 && (wait += delta) > 140) { wait = 0; look(document.elementFromPoint(px, py)) }
  })
}
