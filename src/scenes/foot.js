import { gsap } from 'gsap'
import { view, tall } from '../lib/util.js'
import { chars, words, fit, rise, appear } from '../lib/type.js'

/** The last page. The name has a gap where the I should be, and people keep stepping into it. */
export default function foot({ stage, tl, $, $$ }) {
  const halves = $$('.foot__half').map(el => {
    const line = document.createElement('span')
    line.textContent = el.textContent
    el.replaceChildren(line)
    return { el, line, letters: chars(line) }
  })
  const cast = $$('.foot__cast img'), word = $('.foot__word')
  let who = 0, since = 0, live = false, travelled = 0

  const letters = halves.flatMap(h => h.letters)
  tl.fromTo(letters, { yPercent: i => i % 2 ? 26 : -26 }, { yPercent: 0, duration: .8, ease: 'power2.out', stagger: .05 }, .16)
    .fromTo('.foot__cast', { yPercent: 7 }, { yPercent: 0, duration: .7, ease: 'power2.out' }, .3)
  rise(tl, words($('.foot__line')), .86, { each: .05, duration: .3 })
  appear(tl, $$('.foot__info > div'), .92, { y: 44, duration: .36, each: .05 }); appear(tl, $('.foot__end'), 1.16)

  function layout() {
    halves.forEach(({ el, line }, i) => {
      fit(line, el.offsetWidth, el.offsetHeight, { tallest: tall.matches ? 1.5 : 1.35 })
      line.style.left = i && !tall.matches ? el.offsetWidth - line.offsetWidth + 'px' : 0
    })
  }

  function step(by = 1) {
    cast[who].classList.remove('is-on')
    who = (who + by + cast.length) % cast.length
    cast[who].classList.add('is-on')
    since = 0
    gsap.fromTo(cast[who], { scaleX: .86 }, { scaleX: 1, duration: .5, ease: 'expo.out', overwrite: true })
  }
  cast[0].classList.add('is-on')
  stage.addEventListener('pointermove', e => { // moving across the page flips through them like a pack of cards
    travelled += Math.abs(e.movementX || 0)
    if (travelled > view.w * .16) { travelled = 0; step(Math.sign(e.movementX) || 1) }
  })

  return {
    paint: '#ae9486',
    layout,
    frame(time, dt) { since += dt; if (since > 1.5) step() },
    toggle(on) { live = on },
    /** Where the word stands, so the disc can roll along the same line. */
    ground: () => word.offsetTop + halves[0].el.offsetTop + halves[0].el.offsetHeight,
    stops: [1.6],
    tones: [[.62, 'cream', 'cream', 'B5 Visit us']],
  }
}
