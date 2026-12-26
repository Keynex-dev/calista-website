import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { $$ } from './util.js'

gsap.registerPlugin(SplitText)

/** Split into masked words, so a line can rise into place at any width. */
export const words = el => SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'w' }).words
const CLEAR = 168 // percent of a word's own height that takes it out of its mask, tails and all
/** Words wait under their mask, rise on cue, and leave upwards. Times are timeline positions. */
export function rise(tl, list, at, { each = .05, duration = .42 } = {}) {
  gsap.set(list, { yPercent: CLEAR })
  return tl.to(list, { yPercent: 0, duration, stagger: each, ease: 'power3.out' }, at)
}
export function leave(tl, list, at, { each = .03, duration = .32 } = {}) {
  return tl.to(list, { yPercent: -CLEAR, duration, stagger: each, ease: 'power2.in' }, at)
}
/**
 * Fade something in that can be clicked. While it is invisible it ignores the pointer, but the keyboard
 * can still reach it: focusing it brings its scene on stage (see main.js).
 */
export function appear(tl, el, at, { y = 0, duration = .3, each = 0 } = {}) {
  return tl.fromTo(el, { opacity: 0, y, pointerEvents: 'none' }, { opacity: 1, y: 0, pointerEvents: 'auto', duration, stagger: each, ease: 'power3.out' }, at)
}
export function vanish(tl, el, at, { y = 0, duration = .16 } = {}) {
  return tl.to(el, { opacity: 0, y, pointerEvents: 'none', duration }, at)
}
export const chars = el => SplitText.create(el, { type: 'chars', charsClass: 'c' }).chars

const CAP = .686 // cap height of Archivo, in em

/**
 * Make a line of Archivo fill a box exactly: the height sets the size, and the
 * width is matched on the font's own width axis instead of being squashed.
 */
export function fit(el, width, height, { min = 62, max = 125, tallest = 1.5 } = {}) {
  el.style.transform = 'none'
  el.style.fontSize = height / CAP + 'px'
  const at = stretch => { el.style.fontStretch = stretch + '%'; return el.offsetWidth }
  const lo = at(min), mid = at(100), hi = at(max)
  if (width < lo) {
    // Too narrow even at the narrowest cut: go down a size, then pull the letters taller.
    const k = width / lo, pull = Math.min(tallest, 1 / k)
    el.style.fontStretch = min + '%'
    el.style.fontSize = height / CAP * k + 'px'
    el.style.transform = `scaleY(${pull})`
    return { stretch: min, pull }
  }
  const stretch = width > hi ? max : width < mid ? min + (width - lo) / (mid - lo) * (100 - min) : 100 + (width - mid) / (hi - mid) * (max - 100)
  el.style.fontStretch = stretch + '%'
  return { stretch, pull: 1 }
}

/** Labels whose letters roll over like a counter on hover. The text stays readable to screen readers. */
export function rollLabels(scope = document) {
  for (const el of $$('[data-roll]', scope)) {
    const text = el.textContent
    const row = () => {
      const span = document.createElement('span')
      span.setAttribute('aria-hidden', 'true')
      span.append(...[...text].map((c, i) => { const l = document.createElement('i'); l.textContent = c; l.style.setProperty('--i', i); return l }))
      return span
    }
    const label = document.createElement('span')
    label.className = 'sr-only'
    label.textContent = text
    el.replaceChildren(row(), row())
    el.classList.add('roll')
    el.after(label)
    el.removeAttribute('data-roll')
  }
}
