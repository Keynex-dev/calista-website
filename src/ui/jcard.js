import { gsap } from 'gsap'
import { $, $$, asset, clamp, progress, tall } from '../lib/util.js'
import { rollLabels } from '../lib/type.js'
import { initMagnets } from './magnets.js'
import { products } from '../data/products.js'

const swing = gsap.parseEase('power3.inOut')

/** A product sheet folded like a cassette's J-card: cover, spine, liner notes and a strip of photos. */
export function initJcard({ motion, pause = () => {}, resume = () => {} }) {
  const dialog = $('.jcard'), folds = $('.jcard__folds')
  const s = { open: 0 }
  let now = null, colour = null, busy = false, panels = []

  const image = (src, alt = '', extra = '') => `<img src="${asset(src)}" alt="${alt}" ${extra} decoding="async">`

  function build(p) {
    const i = products.indexOf(p), prev = products.at(i - 1), next = products[(i + 1) % products.length]
    folds.innerHTML = `
      <div class="fold fold--cover"><div class="fold__face"></div></div>
      <div class="fold fold--spine" aria-hidden="true"><div class="fold__face"><i>${p.no}</i><b>${p.name}</b><svg><use href="#mark"/></svg></div></div>
      <div class="fold fold--sheet"><div class="fold__face" data-lenis-prevent>
        <p class="jcard__no">${p.no}</p>
        <h2 id="jcard-title">${p.name}</h2>
        <p class="jcard__price">LKR ${p.price}</p>
        <p class="jcard__note">${p.note}</p>
        <div class="jcard__colours" role="group" aria-label="Colour">${p.colours.map(c => `<button type="button" data-colour="${c.id}" aria-pressed="false"><i style="background:${c.hex}"></i>${c.name}</button>`).join('')}</div>
        <dl>${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="jcard__buy"><a class="btn btn--ink" href="${p.url}" target="_blank" rel="noopener" data-magnetic><span data-roll>Buy at calistaclothing.com</span></a></div>
        <p class="jcard__post">Anywhere in Sri Lanka in 1 to 3 working days. Delivery is LKR 500, or free over LKR 10,000.</p>
        <nav class="jcard__more" aria-label="More pieces"><button type="button" data-go="${prev.id}"><span>Previous</span>${prev.short}</button><button type="button" data-go="${next.id}"><span>Next</span>${next.short}</button></nav>
      </div></div>
      <div class="fold fold--strip"><div class="fold__face" data-lenis-prevent tabindex="0" aria-label="More photos"></div></div>
      <button class="jcard__close" type="button" data-magnetic><span data-roll>Close</span></button>`
    panels = $$('.fold', folds)
    rollLabels(folds); initMagnets(folds)
    $('.jcard__close', folds).addEventListener('click', () => close())
    $$('[data-colour]', folds).forEach(b => b.addEventListener('click', () => paint(b.dataset.colour)))
    $$('[data-go]', folds).forEach(b => b.addEventListener('click', () => turn(b.dataset.go)))
  }

  /** Put a colour on: cover, spine and strip all change. */
  function paint(id, instantly = false) {
    colour = now.colours.find(c => c.id === id) ?? now.colours[0]
    $$('[data-colour]', folds).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.colour === colour.id)))
    const spine = $('.fold--spine .fold__face', folds), strip = $('.fold--strip .fold__face', folds), cover = $('.fold--cover .fold__face', folds)
    spine.style.background = colour.hex
    spine.style.color = colour.dark ? 'var(--cream)' : 'var(--ink)'
    strip.style.background = colour.hex
    strip.scrollTop = 0
    strip.innerHTML = colour.pics.slice(1).map(src => image(src, '', 'loading="lazy"')).join('') + (colour.cuts ?? []).map(src => image(src, '', 'class="is-cut" loading="lazy"')).join('')
    const old = [...cover.children]
    cover.insertAdjacentHTML('beforeend', image(colour.pics[0], `${now.name} in ${colour.name.toLowerCase()}`))
    const fresh = cover.lastElementChild
    if (instantly || !motion) return old.forEach(o => o.remove())
    gsap.fromTo(fresh, { clipPath: 'inset(0 0 100% 0)', scale: 1.12 }, { clipPath: 'inset(0 0 0% 0)', scale: 1, duration: .8, ease: 'power3.inOut', onComplete: () => old.forEach(o => o.remove()) })
    gsap.fromTo([...strip.children], { yPercent: 12, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .6, stagger: .06, ease: 'power3.out', delay: .1 })
  }

  /** Lay the folds out for a given openness. Each panel hangs on the edge of the one before it, like paper. */
  function fold() {
    const down = tall.matches
    let along = 0, depth = 0, flat = 0
    panels.forEach((p, i) => {
      const size = down ? p.offsetHeight : p.offsetWidth
      const e = swing(progress(i * .11, .56 + i * .11, s.open)), angle = (i % 2 ? 1 : -1) * 88 * (1 - e), a = angle * Math.PI / 180
      p.style.transform = down
        ? `translate3d(0, ${along - flat}px, ${depth}px) rotateX(${-angle}deg)`
        : `translate3d(${along - flat}px, 0, ${depth}px) rotateY(${angle}deg)`
      p.style.setProperty('--shade', clamp(Math.abs(Math.sin(a)) * .62))
      along += size * Math.cos(a); depth -= size * Math.sin(a) * (down ? 1 : 1); flat += size
    })
    dialog.style.setProperty('--dim', clamp(s.open * 2.4))
  }

  async function open(id, colourId) {
    const p = products.find(x => x.id === id)
    if (!p || busy) return
    busy = true
    now = p
    build(p)
    paint(colourId ?? p.colours[0].id, true)
    const cover = $('.fold--cover img', folds)
    await Promise.race([cover.decode().catch(() => {}), new Promise(r => setTimeout(r, 600))])
    dialog.showModal()
    dialog.scrollTop = 0
    dialog.append($('.cursor'))
    pause()
    if (history.state?.track !== p.no) history.pushState({ track: p.no }, '', '#' + p.no.toLowerCase())
    busy = false
    if (!motion) return
    s.open = 0; fold()
    gsap.to(s, { open: 1, duration: 1.25, ease: 'none', overwrite: true, onUpdate: fold, onComplete: flatten })
    const words = $$('.fold--sheet .fold__face > *', folds)
    gsap.fromTo(words, { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .045, ease: 'power3.out', delay: .62, clearProps: 'transform' })
    gsap.fromTo($('.jcard__close', folds), { autoAlpha: 0 }, { autoAlpha: 1, duration: .4, delay: 1 })
  }
  // once it is flat it is just a page again: no 3D layers left, so text is sharp and scrolling is native
  const flatten = () => panels.forEach(p => { p.style.transform = 'none'; p.style.setProperty('--shade', 0) })

  function close({ fromHistory = false } = {}) {
    if (!dialog.open || busy) return
    busy = true
    const end = () => {
      busy = false
      dialog.close()
      document.body.append($('.cursor'))
      resume()
      if (!fromHistory && history.state?.track) history.back()
    }
    if (!motion) return end()
    gsap.to(s, { open: 0, duration: .8, ease: 'none', overwrite: true, onUpdate: fold, onComplete: end })
  }

  /** Next or previous piece, without closing the card. */
  function turn(id) {
    now = products.find(x => x.id === id)
    const swap = () => {
      build(now); paint(now.colours[0].id, true)
      history.replaceState({ track: now.no }, '', '#' + now.no.toLowerCase())
      dialog.scrollTop = 0
      $('.jcard__more button:last-child', folds).focus({ preventScroll: true })
    }
    if (!motion) return swap()
    gsap.to(s, { open: .12, duration: .55, ease: 'power2.in', overwrite: true, onUpdate: fold, onComplete() { swap(); fold(); gsap.to(s, { open: 1, duration: .95, ease: 'power1.out', onUpdate: fold, onComplete: flatten }) } })
  }

  document.addEventListener('click', e => {
    const link = e.target.closest('[data-open]')
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault()
    open(link.dataset.open, link.dataset.colour)
  })
  dialog.addEventListener('cancel', e => { e.preventDefault(); close() })
  addEventListener('popstate', () => {
    const p = products.find(x => '#' + x.no.toLowerCase() === location.hash)
    if (dialog.open && !p) close({ fromHistory: true })
    else if (!dialog.open && p) open(p.id)
  })
  return { open, close, fromHash: () => products.find(x => '#' + x.no.toLowerCase() === location.hash)?.id }
}
