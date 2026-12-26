import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { $, root, view } from './util.js'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

/** Smooth scrolling. Everything on the page hangs off this one position. */
export const lenis = new Lenis({ lerp: .095, wheelMultiplier: .95, autoRaf: false })
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add(time => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)

/** Run the whole page backwards to the start, like a tape. */
export function rewind() {
  if (spooling) return
  spooling = true
  root.classList.add('is-rewinding')
  lenis.scrollTo(0, {
    duration: 3.4, lock: true, force: true,
    easing: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2,
    onComplete() { spooling = false; root.classList.remove('is-rewinding') },
  })
}

let spooling = false

/** Go to a scroll position. Far jumps are covered by a whip of tape instead of racing through every scene. */
export function goTo(y, { onArrive } = {}) {
  if (spooling) return
  const distance = Math.abs(y - lenis.scroll)
  if (distance < view.h * 2.2) {
    lenis.scrollTo(y, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4), lock: true, onComplete: onArrive })
    return
  }
  spooling = true
  const spool = $('.spool'), forward = y > lenis.scroll ? 1 : -1
  if (!spool.children.length) spool.append(...Array.from({ length: 7 }, (_, i) => {
    const strip = document.createElement('i')
    strip.style.top = `calc(${i} * 100% / 7 - 1px)`
    strip.style.height = 'calc(100% / 7 + 2px)'
    return strip
  }))
  const strips = [...spool.children]
  gsap.timeline({ onComplete() { spooling = false; gsap.set(spool, { visibility: 'hidden' }); onArrive?.() } })
    .set(spool, { visibility: 'visible' })
    .fromTo(strips, { xPercent: 104 * forward }, { xPercent: 0, duration: .52, ease: 'power3.inOut', stagger: { each: .035, from: 'center' } })
    .add(() => { lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.update() })
    .to(strips, { xPercent: -104 * forward, duration: .62, ease: 'power3.inOut', stagger: { each: .035, from: 'edges' } }, '+=.12')
}
