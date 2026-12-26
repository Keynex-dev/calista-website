import { gsap } from 'gsap'
import { view, clamp, lerp, smooth, progress, finePointer, tall } from '../lib/util.js'
import { words, chars, fit, rise, leave } from '../lib/type.js'
import { loadGL, distanceFor } from '../gl/lens.js'

const NEAREST = 26        // mm from the cassette where the zoom hands over to flying
const BEYOND = -60        // mm behind it where the camera stops
const HUB_GAP = 42.5      // mm between the two hubs of any cassette, including the one in the photo

/**
 * The cover, then a dive through the cassette she is holding.
 * The photograph zooms until its cassette is large enough to swap for the 3D one,
 * which sits at exactly the same place, size and angle. The camera then flies
 * through the right-hand hub and comes out inside the tape.
 */
export default function dive({ stage, tl, $, $$ }) {
  const hero = $('.hero'), cam = $('.hero__cam'), world = $('.hero__world'), word = $('.hero__word'), wall = $('.hero__wall')
  const cover = $('.hero__cover'), hubs = $$('.hub'), halves = $$('.hero__half'), box = $('.gl')
  const letters = halves.map(h => chars(h.firstElementChild))
  const s = { zoom: 0, through: 0, pull: 0, run: 0 }
  const at = {}, look = { x: 0, y: 0, tx: 0, ty: 0 }
  let gl = null, angle = 0, distance = 1000, shown = false

  const text = words($('.manifesto__text'))

  /* 0–1.9 zoom · 1.9–2.6 through the hub · 2.5–4.8 manifesto · 4.7–5.3 tape goes taut · 5–6 the line-up opens inside it */
  tl.to(s, { zoom: 1, duration: 1.9, ease: gsap.parseEase('power1.in') }, 0)
    .to(cover, { autoAlpha: 0, duration: .34 }, .08)
    .to(s, { through: 1, duration: .75 }, 1.9)
    .to(s, { run: 1, duration: 6 }, 0)
    .to(s, { pull: 1, duration: .62, ease: 'power2.inOut' }, 4.66)
  // the paragraph lights up word by word, like a karaoke tape
  rise(tl, text, 2.5, { each: .008, duration: .3 })
  gsap.set(text, { opacity: .2 })
  tl.to(text, { opacity: 1, duration: .12, stagger: .042 }, 2.75)
  leave(tl, text, 4.5, { each: .006 })
  // the headline is printed on the tape; only without 3D is it ordinary text
  tl.fromTo($('.manifesto__line'), { opacity: 0 }, { opacity: 1, duration: .3 }, 1.7).to($('.manifesto__line'), { opacity: 0, duration: .3 }, 4.7)

  function layout() {
    halves.forEach((half, i) => {
      const line = half.firstElementChild
      fit(line, half.offsetWidth, half.offsetHeight, tall.matches ? { tallest: 2.1 } : { tallest: 1.32 })
      line.style.left = i ? half.offsetWidth - line.offsetWidth + 'px' : 0
    })
    const mid = hub => [world.offsetLeft + hub.offsetLeft + hub.offsetWidth / 2, world.offsetTop + hub.offsetTop + hub.offsetHeight / 2]
    const [l, r] = hubs.map(mid)
    at.x = r[0]; at.y = r[1]
    at.scale = (r[0] - l[0]) / HUB_GAP                    // photo pixels per millimetre
    at.tilt = -Math.atan2(r[1] - l[1], r[0] - l[0])        // she is not holding it perfectly level
    at.zoom = distanceFor(at.scale) / NEAREST
  }

  function update() {
    const S = Math.exp(s.zoom * Math.log(at.zoom)), centre = smooth(clamp(s.zoom / .62))
    const x = lerp(at.x, view.w / 2, centre), y = lerp(at.y, view.h / 2, centre)
    const photo = 1 - progress(3, 5.6, S)
    hero.style.visibility = photo ? 'visible' : 'hidden'
    if (photo) {
      hero.style.opacity = photo
      cam.style.transform = `translate(${x - at.x * S}px, ${y - at.y * S}px) scale(${S})`
      // the lettering leaves a little faster than she does
      word.style.transform = `translate(${look.x * -14}px, ${look.y * -8}px)`
      const drift = s.zoom * view.w * .22
      halves[0].style.transform = `translateX(${-drift}px)`
      halves[1].style.transform = `translateX(${drift}px)`
    }
    shown = S > 1.6
    box.style.opacity = gl ? progress(1.7, 2.6, S) : 0
    const mm = at.scale * S
    distance = s.through ? NEAREST + (BEYOND - NEAREST) * s.through : distanceFor(mm)
    at.now = { x: (x - view.w / 2) / mm, y: -(y - view.h / 2) / mm, S }
  }

  function frame(time, dt, velocity) {
    const calm = 1 - clamp(s.zoom * 5)
    look.x += (look.tx * calm - look.x) * .06
    look.y += (look.ty * calm - look.y) * .06
    angle += dt * .7 + velocity * .012
    if (hero.style.visibility !== 'hidden') {
      hubs[0].style.rotate = `${angle * 46}deg`
      hubs[1].style.rotate = `${angle * 57}deg`
      if (calm) {
        word.style.transform = `translate(${look.x * -16}px, ${look.y * -9}px)`
        world.style.transform = `translate(${look.x * 9}px, ${look.y * 4}px)`
        wall.style.transform = `translate(${look.x * -26}px, ${look.y * -14}px)`
      }
    }
    if (!gl || !shown) return
    const settle = progress(1.8, 6, at.now.S)
    const swing = Math.sin(progress(2, 22, at.now.S) * Math.PI) * .34
    gl.dive({
      distance, x: at.now.x, y: at.now.y,
      roll: at.tilt * (1 - settle), tilt: -swing, angle, played: .32,
      tape: s.through ? 1 : progress(5.4, 9, at.now.S), pull: s.pull, spread: 1,
      phase: time * .1 + 1.9 + s.run * 5.2, run: time * .02 + s.run * 2.4 + s.pull * s.pull * 1.2,
    })
  }

  if (finePointer.matches) addEventListener('pointermove', e => { look.tx = e.clientX / view.w * 2 - 1; look.ty = e.clientY / view.h * 2 - 1 }, { passive: true })

  return {
    layout, update, frame,
    stops: [0, 3.9],
    tones: tall.matches ? [[0, 'ink', 'cream', view.w < 660 ? 'Scroll' : 'Scroll to press play'], [.4, 'off', 'off', 'Play'], [2.2, 'cream', 'cream', 'Volume 01']] : [[0, 'ink', 'ink', 'Scroll to press play'], [1.05, 'off', 'off', 'Play'], [2.2, 'cream', 'cream', 'Volume 01']],
    toggle(live) { if (live && gl) gl.mount(box) },
    /** How tall the taut tape is on screen, so the next scene can open inside it. */
    band: () => gl ? gl.bandHeight(BEYOND, 1) : .16,
    /** Runs once, as the loader opens. */
    intro() {
      const outwards = [...letters[0]].reverse().map((l, i) => [l, letters[1][i]])
      const t = gsap.timeline({ defaults: { ease: 'expo.out' } })
      outwards.forEach((pair, i) => t.from(pair, { yPercent: 104, duration: 1.5 }, .12 + i * .09))
      t.from(world, { scale: 1.09, transformOrigin: '50% 100%', duration: 2.1, clearProps: 'scale' }, 0)
        .from(words($('.hero__title em')), { yPercent: 110, duration: 1.2, stagger: .08 }, .62)
        .from([$('.hero__vol'), $('.hero__lead'), $('.hero__cta')], { autoAlpha: 0, y: 26, duration: 1.1, stagger: .09 }, .8)
        .fromTo('.nav > *, .deck', { autoAlpha: 0 }, { autoAlpha: 1, duration: .9, ease: 'none' }, .7)
      return t
    },
    async load() {
      gl = await loadGL()
      if (gl && this.live !== false) gl.mount(box)
      update()
    },
  }
}
