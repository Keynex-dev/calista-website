import { gsap } from 'gsap'
import { $, root, clamp, view } from '../lib/util.js'
import { lenis } from '../lib/scroll.js'
import { scenes } from '../lib/scene.js'

/** The small tape deck in the corner: tape moves from one reel to the other as you read, and it names what is playing. */
export function initDeck() {
  const deck = $('.deck'), box = $('.deck__title'), packL = $('.deck__pack--l'), packR = $('.deck__pack--r')
  const theme = $('meta[name=theme-color]')
  const hubs = [$('.deck__hub--l'), $('.deck__hub--r')]
  let title = '', angle = 0, tone = '', deckTone = '', links = null

  function say(text) {
    if (text === title) return
    const first = !title
    title = text
    const old = [...box.children], next = document.createElement('span')
    next.textContent = text
    box.append(next)
    if (first) return old.forEach(o => o.remove())
    gsap.to(old, { yPercent: -110, duration: .6, ease: 'expo.out', onComplete: () => old.forEach(o => o.remove()) })
    gsap.from(next, { yPercent: 110, duration: .7, ease: 'expo.out' })
  }

  function read() {
    // the topmost live scene sets the colours and the title
    let now = null, paint = ''
    for (const s of scenes.values()) if (s.live && s.tones) {
      const t = s.tl.time()
      if (s.paint && t > .5) paint = s.paint // the browser's own bar joins in on phones
      for (const mark of s.tones) if (t >= mark[0]) now = mark
    }
    if (!now) return
    if (now[1] !== tone) root.dataset.tone = tone = now[1]
    if (now[2] !== deckTone) root.dataset.deck = deckTone = now[2]
    const side = now.links?.() ?? now[4] ?? ''
    if (side !== links) root.dataset.links = links = side
    say(root.classList.contains('is-rewinding') ? 'Rewinding' : now[3])
    if (paint && paint !== theme.content) theme.content = paint
  }

  gsap.ticker.add((time, delta) => {
    read()
    const p = clamp(lenis.scroll / Math.max(1, root.scrollHeight - view.h))
    // a full pack shrinks by area, not by radius, just like real tape
    packL.setAttribute('r', Math.sqrt(25 + 131 * (1 - p)).toFixed(2))
    packR.setAttribute('r', Math.sqrt(25 + 131 * p).toFixed(2))
    angle += .5 * delta / 16 + lenis.velocity * .35
    hubs[0].style.rotate = `${angle * .8}deg`
    hubs[1].style.rotate = `${angle * 1.1}deg`
  })
  return deck
}
