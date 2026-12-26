import { view, clamp, lerp, smooth, progress, root, tall } from '../lib/util.js'
import { words, rise, leave } from '../lib/type.js'

/* Archivo's zero, measured in the font: stretch, advance width and half the width of its hole, in em. */
const ZERO = [[62, .444, .033], [75, .52, .054], [100, .667, .0955], [125, .811, .1335]]
const HOLE = .222, CAP = .686 // half the height of that hole, and the height of a digit
const between = (column, x, key) => {
  let i = 0
  while (i < ZERO.length - 2 && x > ZERO[i + 1][column]) i++
  const a = ZERO[i], b = ZERO[i + 1]
  return lerp(a[key], b[key], clamp((x - a[column]) / (b[column] - a[column])))
}

/* When the counter reaches each year (in screens), and when it moves on. */
const YEARS = [[1990, .62, 1.42], [2023, 1.86, 2.36], [2025, 2.58, 3.06], [2026, 3.22, 3.74]]
const BLANK = 3.78, THROUGH = 5.06 // 0000, and into the zero

/** Position of each wheel for a reading, like a real tape counter: a wheel only moves while the one after it passes nine. */
function wheels(reading) {
  const at = [0, 0, 0, reading]
  for (let i = 2; i >= 0; i--) {
    const place = 10 ** (3 - i)
    at[i] = Math.floor(reading / place + 1e-9) + clamp(at[i + 1] % 10 - 9)
  }
  return at
}

/**
 * The brand's story on a tape counter. It opens in the face of a watch, stops at
 * four years, is reset to 0000 for the line without a name, and is left through the last zero.
 */
export default function story({ stage, tl, $, $$, watch }) {
  const counter = $('.counter')
  const drums = $$('.drum').map(el => {
    const wheel = document.createElement('div')
    wheel.className = 'drum__wheel'
    const faces = Array.from({ length: 10 }, (_, n) => { const b = document.createElement('b'); b.textContent = n; return b })
    wheel.append(...faces); el.append(wheel)
    return { el, wheel, faces }
  })
  const zero = drums[3].faces[0]
  const s = { reading: 1977, reset: 0, up: 0, blank: 0, zoom: 0 }
  const at = {}

  tl.to(s, { up: 1, duration: .62, ease: 'power3.out' }, .34)
    .to(s, { reading: 1990, duration: .62, ease: 'power2.out' }, .34)
  YEARS.forEach(([year, arrive, go], i) => {
    if (i) tl.to(s, { reading: year, duration: arrive - YEARS[i - 1][2] + .06, ease: 'power2.inOut' }, YEARS[i - 1][2] - .02)
    const note = words($(`li[data-year="${year}"] p`))
    rise(tl, note, arrive + (i ? -.12 : .06), { each: .012, duration: .3 })
    leave(tl, note, go - .06, { each: .006, duration: .2 })
  })
  tl.to(s, { reset: 1, duration: .62 }, BLANK)
    .to(s, { blank: 1, duration: .3 }, BLANK + .3)
  const line = words($('.noname__line')), text = words($('.noname__text'))
  rise(tl, line, BLANK + .34, { each: .05 }); rise(tl, text, BLANK + .56, { each: .01, duration: .3 })
  tl.fromTo('.noname__pic', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: .5, ease: 'power3.inOut' }, BLANK + .2)
    .fromTo('.noname__pic img', { scale: 1.35, yPercent: 14 }, { scale: 1, yPercent: 0, duration: 1.3, ease: 'power2.out' }, BLANK + .2)
    .to('.noname__pic', { clipPath: 'inset(0% 0 100% 0)', duration: .34, ease: 'power3.in' }, THROUGH - .24)
  leave(tl, line, THROUGH - .26, { each: .02, duration: .22 }); leave(tl, text, THROUGH - .3, { each: .003, duration: .2 })
  tl.to(s, { zoom: 1, duration: .86, ease: 'power1.inOut' }, THROUGH)

  function layout() {
    // four in a row, or two by two on a phone
    const portrait = tall.matches, cols = portrait ? 2 : 4
    const pad = parseFloat(getComputedStyle(counter).paddingLeft), dw = (view.w - 2 * pad) / cols
    let dh = view.h * (portrait ? .225 : view.h > 480 ? .54 : .46), size = dh / CAP
    const top = view.h * (portrait ? .115 : .135)
    const fits = dw * .97 / size, stretch = clamp(between(1, fits, 0), 62, 125)
    if (fits < ZERO[0][1]) size = dw * .97 / ZERO[0][1]
    const pull = Math.min(1.3, dh / (size * CAP))
    dh = size * CAP * pull
    const radius = dh / 2 / Math.tan(Math.PI / 10) * 1.04
    drums.forEach((d, i) => {
      const x = i % cols * dw, y = Math.floor(i / cols) * dh * 1.09
      Object.assign(d.el.style, { left: pad + x + 'px', top: top + y + 'px', width: dw + 'px', height: dh + 'px', perspective: view.h * 2.6 + 'px' })
      d.x = pad + x + dw / 2; d.y = top + y + dh / 2
      d.wheel.style.fontSize = size + 'px'
      d.wheel.style.fontStretch = stretch + '%'
      d.faces.forEach((f, n) => { f.style.transform = `rotateX(${-36 * n}deg) translateZ(${radius}px) scaleY(${pull})` })
    })
    Object.assign(at, { size, stretch, pull, radius, bottom: top + dh * (portrait ? 2.09 : 1) })
    // far enough through the zero that its hole is bigger than the screen
    at.deep = Math.max(view.w / 2 / (between(0, 125, 2) * size), view.h / 2 / (HOLE * size * pull * .72)) * 1.08
    stage.style.setProperty('--under', at.bottom + 'px')
  }

  const camera = () => {
    const S = Math.exp(s.zoom * Math.log(at.deep)), m = smooth(clamp(s.zoom * 1.5)), d = drums[3]
    return { S, x: lerp(d.x, view.w / 2, m), y: lerp(d.y, view.h / 2, m), stretch: lerp(at.stretch, 125, smooth(progress(0, .55, s.zoom))) }
  }

  function update(t) {
    // seen through the blank face of the watch in the last picture
    const w = t < .86 && watch()
    stage.style.clipPath = w ? w.R > 9e4 ? 'none' : `circle(${w.R}px at ${w.x}px ${w.y}px)` : t < .86 ? 'circle(0px at 50% 50%)' : 'none'

    const now = wheels(s.reading), c = camera()
    drums.forEach((d, i) => {
      // reset: every wheel runs on to its next zero, one after the other
      const digit = Math.round(now[i]) % 10, run = smooth(progress(i * .13, .61 + i * .13, s.reset))
      const p = now[i] + run * (10 - digit)
      if (p !== d.p) {
        d.p = p
        d.wheel.style.transform = `translateZ(${-at.radius}px) rotateX(${p * 36}deg)`
        d.faces.forEach((f, n) => {
          const off = Math.abs(((n - p) % 10 + 15) % 10 - 5)
          f.style.opacity = clamp(1.04 - off * 1.12)
        })
      }
      const lit = i === 3 ? progress(0, .14, s.zoom) : 0
      d.el.style.opacity = lerp(1, .07, s.blank * (1 - lit))
      d.el.style.translate = `0 ${(1 - s.up) * view.h * (.5 + i * .16)}px`
    })
    const d = drums[3]
    counter.style.transform = s.zoom ? `translate(${c.x - d.x * c.S}px, ${c.y - d.y * c.S}px) scale(${c.S})` : 'none'
    zero.style.fontStretch = c.stretch + '%'
    root.classList.toggle('is-noname', t > BLANK + .2 && t < THROUGH - .1)
  }

  return {
    paint: '#eaf0ee',
    layout, update,
    toggle(live) { if (!live) root.classList.remove('is-noname') },
    /** The hole in the last zero, which the next scene is seen through. */
    zero() {
      const c = camera()
      return { x: c.x, y: c.y - .0085 * at.size * at.pull * c.S, w: between(0, c.stretch, 2) * at.size * c.S * 1.04, h: HOLE * at.size * at.pull * c.S * 1.02, through: s.zoom }
    },
    stops: [...YEARS.map(y => y[1] + .3), BLANK + .95],
    tones: [[.3, 'cream', 'cream', 'B3 The story'], [.62, 'ink', 'ink', 'B3 The story'], [BLANK + .2, 'ink', 'ink', 'No name'], [THROUGH - .1, 'ink', 'ink', 'B4 Instagram']],
  }
}
