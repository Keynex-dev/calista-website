import { gsap } from 'gsap'
import { asset, view, lerp, tall } from '../lib/util.js'
import { words, rise, leave, appear, vanish } from '../lib/type.js'

/* Resting places of the three columns: left (the middle one: centre), top and height, as shares of the stage. */
const WIDE = [[.055, .37, .54], [.615, .085, .8], [.805, .27, .46]]
const TALL = [[-.17, .36, .36], [.5, .2, .56], [.79, .25, .33]]

/** Side B, first track: the campaign film, playing in three places at once. */
export default function film({ stage, tl, $, $$ }) {
  const cols = $$('.fcol'), videos = $$('video'), pause = $('[data-film-toggle]'), line = $('.film__line')
  const s = { part: 0, drift: 0, on: 0 }
  const box = []
  let playing = true, live = false
  // the headline weaves through the picture: first line behind the columns, second line in front
  const behind = $('.film__line > span'), front = $('.film__line > em')
  const first = words(behind), second = words(front)
  const back = document.createElement('div'); back.className = 'film__line'; back.setAttribute('aria-hidden', 'true')
  back.append(behind.cloneNode(true)); stage.prepend(back)
  behind.style.opacity = 0
  const firstBack = [...back.querySelectorAll('.w')]
  videos.forEach((v, i) => { cols[i].style.background = `url("${v.poster}") 50% / cover` }) // never an empty frame, however slow the clip is to start

  tl.set(s, { on: 1 }, .97)
    .to(s, { part: 1, duration: .85, ease: 'power3.inOut' }, 1.06)
    .to(s, { drift: 1, duration: 2.4 }, 1.06)
  rise(tl, firstBack, 1.5, { each: .06 }); rise(tl, second, 1.72, { each: .08 })
  leave(tl, second, 2.6, { each: .05 }); leave(tl, firstBack, 2.56, { each: .04 })
  gsap.set(first, { yPercent: 0 })

  function layout() {
    const total = Math.max(view.w, view.h * 27 / 16), w = total / 3, h = w * 16 / 9
    const clear = back.offsetLeft + back.firstElementChild.offsetLeft + back.firstElementChild.offsetWidth - view.w * .012 // where the headline ends
    cols.forEach((c, i) => {
      c.style.width = w + 1 + 'px'; c.style.height = h + 'px'
      const upright = tall.matches, [l, t, share] = (upright ? TALL : WIDE)[i]
      const V = upright ? view.h - view.safe : view.h, k = share * V / h
      let x = l * view.w
      if (i === 1) x -= w * k / 2
      if (i === 1 && !upright) x = Math.max(x, clear)
      if (i === 0 && upright) x = Math.max(x, w * k * -.45) // it always peeks in
      box[i] = { x0: view.w / 2 + (i - 1.5) * w, y0: (view.h - h) / 2, x1: x, y1: t * V, k, w, h }
    })
  }

  const spot = i => {
    const b = box[i], k = lerp(1, b.k, s.part), slide = (s.drift - .3) * [-.16, .05, -.26][i] * view.h * s.part
    return { x: lerp(b.x0, b.x1, s.part), y: lerp(b.y0, b.y1, s.part) + slide, k, w: b.w * k, h: b.h * k }
  }

  function update() {
    stage.style.opacity = s.on ? '' : .001 // until now the still on the cassette label is standing in for it
    cols.forEach((c, i) => { const p = spot(i); c.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${p.k})` })
    run()
  }

  function run() {
    const go = live && playing && s.on
    for (const v of videos) {
      if (go && v.paused) v.play().catch(() => {})
      if (!go && !v.paused) v.pause()
    }
  }

  pause.addEventListener('click', () => {
    playing = !playing
    pause.textContent = playing ? 'Pause the film' : 'Play the film'
    pause.setAttribute('aria-pressed', String(!playing))
    run()
  })
  appear(tl, pause, 1.9, { duration: .15 }); vanish(tl, pause, 2.6)

  return {
    paint: '#0e1518',
    layout, update,
    prepare() { for (const v of videos) { v.src = asset(v.dataset.src); v.preload = 'auto'; v.load() } run() },
    toggle(on) { live = on; run() },
    /** Where the middle column is right now: the next scene opens inside it. */
    centre: () => spot(1),
    stops: [2.2],
    tones: [[.97, 'cream', 'cream', 'B1 The film']],
  }
}
