import { gsap } from 'gsap'
import { $, $$, asset, root, finePointer, tall } from '../lib/util.js'

/**
 * The tracklist. It is the paper insert of the tape: two halves, Side A and Side B, folding out
 * from the middle. Pointing at a track shows its picture on the opposite half.
 */
export function initInsert({ motion, pause = () => {}, resume = () => {}, jump }) {
  const dialog = $('.insert'), pic = $('.insert__pic'), halves = $$('.insert__side'), links = $$('.insert__sides a')
  const close = $('[data-menu-close]'), lines = $$('.insert h2, .insert li > a > span')
  let after = null
  const pictures = new Map()

  const tl = gsap.timeline({ paused: true, onReverseComplete: done })
  if (motion) {
    const portrait = tall.matches, axis = portrait ? 'rotationX' : 'rotationY'
    gsap.set(halves[0], { transformOrigin: portrait ? '50% 0' : '100% 50%' })
    gsap.set(halves[1], { transformOrigin: portrait ? '50% 0' : '0 50%' })
    tl.fromTo(halves[0], { [axis]: portrait ? -92 : 92 }, { [axis]: 0, duration: .85, ease: 'power3.inOut' }, 0)
      .fromTo(halves[1], { [axis]: -92 }, { [axis]: 0, duration: .85, ease: 'power3.inOut' }, portrait ? .1 : 0)
      .fromTo(lines, { yPercent: 125 }, { yPercent: 0, duration: .75, stagger: .022, ease: 'power3.out' }, .42)
      .fromTo(close, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 }, .7)
  }

  function open() {
    dialog.showModal()
    pause()
    dialog.append($('.cursor'))
    if (motion) tl.timeScale(1).play(0)
    if (finePointer.matches) for (const a of links) if (a.dataset.pic && !pictures.has(a)) { // the pictures are only fetched once the menu is used
      const img = new Image(); img.alt = ''; img.src = asset(a.dataset.pic); pictures.set(a, img); pic.append(img)
    }
  }
  function shut(then = null) {
    after = then
    hide()
    if (motion) tl.timeScale(1.7).reverse(); else done()
  }
  function done() {
    if (!dialog.open) return
    dialog.close()
    document.body.append($('.cursor'))
    resume()
    after?.(); after = null
  }

  function show(a) {
    const img = pictures.get(a)
    if (!img || tall.matches) return
    pic.classList.toggle('is-left', halves[1].contains(a))
    for (const [link, other] of pictures) { other.classList.toggle('is-on', link === a); link.classList.toggle('is-on', link === a) }
    pic.classList.add('is-on')
    if (motion) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.1, ease: 'expo.out', overwrite: true })
  }
  function hide() { pic.classList.remove('is-on'); links.forEach(a => a.classList.remove('is-on')) }

  $$('[data-menu-open]').forEach(b => b.addEventListener('click', open))
  close.addEventListener('click', () => shut())
  dialog.addEventListener('cancel', e => { e.preventDefault(); shut() })
  for (const a of links) {
    a.addEventListener('pointerenter', () => show(a))
    a.addEventListener('focus', () => show(a))
    a.addEventListener('pointerleave', hide)
    a.addEventListener('click', e => {
      if (!jump) return shut() // plain page: the anchor does the work
      e.preventDefault()
      const [name, stop = 0] = a.dataset.jump.split(':')
      shut(() => jump(name, +stop))
    })
  }
  return { open, shut }
}
