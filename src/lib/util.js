export const root = document.documentElement
export const $ = (selector, el = document) => el.querySelector(selector)
export const $$ = (selector, el = document) => [...el.querySelectorAll(selector)]

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const progress = (a, b, x) => clamp((x - a) / (b - a))
export const smooth = t => t * t * (3 - 2 * t)
export const mix = (from, to, a, b, x) => lerp(from, to, smooth(progress(a, b, x)))

/** Public files, wherever the site is hosted. */
export const asset = path => import.meta.env.BASE_URL + path.replace(/^\//, '')

export const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
export const tall = matchMedia('(max-aspect-ratio: 6/5)')

/* The stage is always one large viewport high (100lvh), even when a phone's
   toolbar is showing. innerHeight is not, so measure the real thing. */
const probe = height => {
  const el = document.createElement('div')
  el.style.cssText = `position:fixed;top:0;width:0;height:${height};visibility:hidden;pointer-events:none`
  document.body.append(el)
  return el
}
const large = probe('100lvh'), small = probe('100svh')
export const view = { w: innerWidth, h: innerHeight, safe: 0, beat: innerHeight }
export function measureView() {
  view.w = root.clientWidth
  view.h = large.offsetHeight || innerHeight
  view.safe = small.offsetHeight ? view.h - small.offsetHeight : 0 // the strip at the bottom that a phone's own bars cover while they show
  view.beat = view.h * (parseFloat(getComputedStyle(root).getPropertyValue('--pace')) || 1) // how far to scroll for one step of a timeline
  return view
}
measureView()

/** Ask for a scene's pictures early, so nothing pops in once it is on screen. */
export function warm(el) {
  for (const img of $$('img[loading=lazy]', el)) {
    if (!img.getClientRects().length) continue // not used at this screen size
    img.loading = 'eager'
    img.decode?.().catch(() => {})
  }
}
