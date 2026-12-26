import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { $, $$, view, measureView, warm, tall } from './util.js'
import { lenis } from './scroll.js'

/** Every scene on the page, in order. */
export const scenes = new Map()

/**
 * A scene is a tall section with one pinned stage. Its timeline is measured in
 * beats. One beat is --pace screens of scrolling (see base.css), so the whole
 * film can be played faster or slower with a single number.
 *
 * build() receives the stage and the timeline and may return:
 *   layout()        measure things; runs before every ScrollTrigger refresh
 *   update(t)       runs whenever the scroll moves this scene
 *   frame(time, dt) runs every frame while the scene is on screen
 *   toggle(live)    entering or leaving
 *   stops           places to jump to, in beats
 *   tones           [[t, nav colour, deck colour, title, colour of the right-hand links]]
 */
export function addScene(name, build) {
  const section = $(`[data-scene="${name}"]`)
  const stage = $('.stage', section)
  const span = parseFloat(getComputedStyle(section).getPropertyValue('--len')) - 1
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  const scene = { name, section, stage, span, tl, live: false }
  Object.assign(scene, build({ tl, stage, section, span, $: s => $(s, section), $$: s => $$(s, section), scene }))
  tl.set({}, {}, span) // the timeline is exactly as long as the scene is pinned
  tl.eventCallback('onUpdate', () => scene.update?.(tl.time()))

  const first = scenes.size === 0, last = section.matches('footer')
  // checked on every update, because a jump can skip a scene's whole range without ever "entering" it
  const check = self => setLive(self.isActive || (first && self.progress === 0) || (last && self.progress === 1))
  scene.trigger = ScrollTrigger.create({
    trigger: section,
    start: () => section.offsetTop,
    end: () => section.offsetTop + span * view.beat,
    animation: tl,
    scrub: true,
    onToggle: check,
    onUpdate: check,
    onRefresh: self => { check(self); scene.update?.(tl.time()) },
  })
  function setLive(live) {
    if (live === scene.live) return
    scene.live = live
    stage.classList.toggle('is-live', live)
    if (live) { // get this scene and the next two ready
      const list = [...scenes.values()], i = list.indexOf(scene)
      for (const next of list.slice(i, i + 3)) warmScene(next)
    }
    scene.toggle?.(live)
  }
  scenes.set(name, scene)
  return scene
}

function warmScene(scene) {
  if (scene.warm) return
  scene.warm = true
  warm(scene.section)
  scene.prepare?.()
}

/** Scroll position of a moment in a scene, in beats. */
export const when = (name, t) => scenes.get(name).section.offsetTop + t * view.beat

/** Scroll position of a named stop, for example place('lineup', 2). */
export const place = (name, stop = 0) => when(name, scenes.get(name).stops?.[stop] ?? 0)

export function startScenes() {
  const layoutAll = () => { measureView(); for (const s of scenes.values()) s.layout?.() }
  layoutAll()
  ScrollTrigger.addEventListener('refreshInit', layoutAll)
  ScrollTrigger.refresh()
  gsap.ticker.add((time, delta) => {
    const dt = Math.min(delta, 60) / 1000
    for (const s of scenes.values()) if (s.live) s.frame?.(time, dt, lenis.velocity)
  })
  // Portrait and landscape are different films: rebuild from the start when the screen is turned.
  tall.addEventListener('change', () => location.reload())
}
