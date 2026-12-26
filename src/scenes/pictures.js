import { $ as one, view, clamp, lerp, smooth, progress, tall } from '../lib/util.js'
import { words, rise } from '../lib/type.js'

const PHOTO = { w: 1600, h: 2000 }
/* Per picture: how long it stays, and its crop on arrival and on leaving (x, y, x, y from 0 to 1). */
const SHOTS = [
  { stay: .74, wide: [.5, 0, .5, 0], tall: [0, 0, .1, 0] },     // the camera
  { stay: .74, wide: [.5, 0, .5, 0], tall: [0, 0, .22, 0] },    // the flip phones
  { stay: 1.2, wide: [.5, 0, .5, .92], tall: [0, 0, 1, 1] },    // the records
  { stay: 1.12, wide: [.5, 0, .5, .74], tall: [0, 0, .62, 1] }, // the watch
]
const GO = .84, START = 1, WAIT = .4

/** A tunnel of photographs: through a camera lens, a phone screen, a record label and a watch face. */
export default function pictures({ stage, tl, $$, frameOf }) {
  const s = { open: 0 }
  let arrive = START
  const shots = $$('.shot').map((el, i) => {
    const img = one('img', el), caption = one('figcaption', el)
    // the caption is printed on the photo, so both live on one sheet that moves as a whole
    const frame = document.createElement('div'), sheet = document.createElement('div')
    frame.className = 'shot__view'; sheet.className = 'shot__sheet'
    img.before(frame); frame.append(sheet); sheet.append(img, caption)
    const line = document.createElement('span')
    line.textContent = caption.firstChild.textContent.trim()
    caption.firstChild.replaceWith(line, ' ')
    const [u, v, r] = el.dataset.portal.split(' ').map(Number)
    const shot = { el, frame, sheet, u, v, r, pan: SHOTS[i], arrive, go: arrive + SHOTS[i].stay }
    rise(tl, [...caption.querySelectorAll('span')].flatMap(x => words(x)), arrive - (i ? .3 : .24), { each: .05 })
    arrive = shot.go + GO
    return shot
  })
  tl.to(s, { open: 1, duration: .8, ease: 'power3.inOut' }, .16)

  let t = 0
  const at = { w0: 1, h0: 1 }

  function layout() {
    const k = Math.max(view.w / PHOTO.w, view.h / PHOTO.h)
    at.w0 = PHOTO.w * k; at.h0 = PHOTO.h * k
    for (const { sheet } of shots) { sheet.style.width = at.w0 + 'px'; sheet.style.height = at.h0 + 'px' }
  }

  /** Where picture i is at time t, and the round way out of it. */
  function pose(i) {
    const { pan, u, v, r, arrive, go } = shots[i]
    const [x0, y0, x1, y1] = tall.matches ? pan.tall : pan.wide
    const p = smooth(progress(arrive + .26, go + .1, t)), breath = lerp(1, 1.055, progress(arrive - .5, go + GO, t))
    const { w0, h0 } = at, w = w0 * breath, h = h0 * breath
    // breathing grows the photo around its way out
    const x = clamp(-(w0 - view.w) * lerp(x0, x1, p) - (w - w0) * u, view.w - w, 0)
    const y = clamp(-(h0 - view.h) * lerp(y0, y1, p) - (h - h0) * v, view.h - h, 0)
    const z = clamp((t - go) / GO), q = z * z * (3 - 2 * z) * .5 + z * .5
    // While the opening is small the photo zooms exactly as fast, so it stays inside the lens, screen or label.
    const start = r * w, hold = Math.max(start, Math.min(view.w, view.h) * .13)
    const px = x + u * w, py = y + v * h
    let R = start, S = 1, X = x, Y = y, hx = px, hy = py
    if (z > 0) {
      const m = smooth(clamp(z * 1.3))
      const zoomed = R => R < hold ? R / start : hold / start * Math.pow(R / hold, .5)
      const place = () => {
        S = zoomed(R)
        X = clamp(lerp(px, view.w / 2, m) - u * w * S, view.w - w * S, 0) // never show the edge of the paper
        Y = clamp(lerp(py, view.h / 2, m) - v * h * S, view.h - h * S, 0)
        hx = X + u * w * S; hy = Y + v * h * S
        return Math.hypot(Math.max(hx, view.w - hx), Math.max(hy, view.h - hy)) * 1.02 // enough to clear the farthest corner
      }
      const far = place()
      R = Math.exp(lerp(Math.log(start), Math.log(far), q))
      place()
      if (z === 1) R = 1e5
    }
    return { X, Y, S: S * breath, z, hole: z > 0 ? { x: hx, y: hy, R } : null }
  }

  function update(time) {
    t = time
    const short = Math.min(view.w, view.h) / 2
    let hole = null // the opening the next picture is seen through
    shots.forEach((shot, i) => {
      // A picture you have passed waits a moment behind the next one, at its normal size. On the way back up it is painted
      // there first, out of sight; painted while zoomed in, it would take many times the memory.
      const passed = t >= shot.go + GO
      const on = (i === 0 || t > shots[i - 1].go) && (t < shot.go + GO + WAIT || i === shots.length - 1)
      shot.el.style.visibility = on ? 'visible' : 'hidden'
      if (!on) { hole = null; return }
      const p = pose(i)
      shot.sheet.style.transform = passed ? 'none' : `translate(${p.X}px, ${p.Y}px) scale(${p.S})`
      if (hole && hole.R < 9e4) {
        // a small print of this picture sits in the opening, then grows until it is the page
        const k = Math.min(1, hole.R / short)
        let x = hole.x - view.w / 2 * k, y = hole.y - view.h / 2 * k
        x = x > 0 ? Math.min(x, Math.max(0, hole.x - hole.R)) : Math.max(x, Math.min(0, hole.x + hole.R - view.w))
        y = y > 0 ? Math.min(y, Math.max(0, hole.y - hole.R)) : Math.max(y, Math.min(0, hole.y + hole.R - view.h))
        shot.frame.style.transform = `translate(${x}px, ${y}px) scale(${k})`
        shot.frame.style.clipPath = `circle(${hole.R / k}px at ${(hole.x - x) / k}px ${(hole.y - y) / k}px)`
      } else { shot.frame.style.transform = 'none'; shot.frame.style.clipPath = 'none' }
      hole = p.hole
    })
    // the first picture opens inside the middle film column
    if (s.open < 1) {
      const f = frameOf(), e = s.open
      stage.style.clipPath = `inset(${lerp(f.y, 0, e)}px ${lerp(view.w - f.x - f.w, 0, e)}px ${lerp(view.h - f.y - f.h, 0, e)}px ${lerp(f.x, 0, e)}px)`
      stage.style.opacity = progress(0, .16, t)
    } else { stage.style.clipPath = 'none'; stage.style.opacity = 1 }
  }

  return {
    paint: '#c9d1d0',
    layout, update,
    /** The opening in the last picture: its blank watch face becomes the next scene. */
    watch: () => pose(shots.length - 1).hole,
    stops: shots.map(x => x.arrive + .08),
    tones: tall.matches ? [
      [.45, 'cream', 'cream', 'B2 The pictures'], [.86, 'ink', 'cream', 'B2 The pictures', 'cream'], [shots[1].arrive - .2, 'ink', 'ink', 'B2 The pictures'],
      [shots[2].go + .24, 'cream', 'cream', 'B2 The pictures'], [shots[3].arrive - .25, 'ink', 'cream', 'B2 The pictures'], [shots[3].go + .2, 'cream', 'cream', 'B2 The pictures'],
    ] : [
      [.45, 'cream', 'cream', 'B2 The pictures'], [.86, 'ink', 'ink', 'B2 The pictures', 'cream'], [shots[1].arrive - .2, 'ink', 'ink', 'B2 The pictures'],
      [shots[2].go - .4, 'cream', 'cream', 'B2 The pictures'], [shots[3].arrive - .22, 'ink', 'ink', 'B2 The pictures'],
      [shots[3].go - .34, 'ink', 'cream', 'B2 The pictures', 'cream'], [shots[3].go + .1, 'cream', 'cream', 'B2 The pictures'],
    ],
  }
}
