import { root, $, $$, asset } from './lib/util.js'
import { initInsert } from './ui/insert.js'
import { initJcard } from './ui/jcard.js'
import { initMagnets } from './ui/magnets.js'
import { rollLabels } from './lib/type.js'

/* Two versions of the same page: a plain one, for people who asked for less motion, and the one that plays. */
clearTimeout(window.__fallback) // the script has arrived, so from here on it is responsible
if (root.classList.contains('is-motion')) {
  play().catch(error => { // a scene failed to load: the plain page is complete, so show that
    console.warn('Showing the plain page:', error)
    root.classList.remove('is-motion', 'is-loading')
    still()
  })
} else still()

/* Links like #polo keep working, although the page has no normal flow. */
const PLACES = { clothes: ['lineup', 0], 'old-school': ['split', 0], polo: ['polo', 0], film: ['film', 0], pictures: ['pictures', 0], story: ['story', 0], noname: ['story', 4], instagram: ['wheel', 0], visit: ['foot', 0] }

async function play() {
  const [scroll, scene, { runLoader }, { initDeck }, { initCursor }, ...builders] = await Promise.all([
    import('./lib/scroll.js'), import('./lib/scene.js'), import('./ui/loader.js'), import('./ui/deck.js'), import('./ui/cursor.js'),
    import('./scenes/dive.js'), import('./scenes/lineup.js'), import('./scenes/split.js'), import('./scenes/polo.js'), import('./scenes/flip.js'),
    import('./scenes/film.js'), import('./scenes/pictures.js'), import('./scenes/story.js'), import('./scenes/wheel.js'), import('./scenes/foot.js'),
  ])
  const { lenis, goTo, rewind } = scroll, { addScene, startScenes, scenes, place } = scene
  const [dive, lineup, split, polo, flip, film, pictures, story, wheel, foot] = builders.map(b => b.default)
  history.scrollRestoration = 'manual'
  scrollTo(0, 0)

  const wait = ms => new Promise(r => setTimeout(r, ms))
  const cover = Promise.all([document.fonts.load('900 20px Archivo'), document.fonts.load('italic 400 20px Bodoni'), $('.hero__girl').decode?.().catch(() => {})])
  await document.fonts.load('900 20px Archivo').catch(() => {}) // the lettering is measured, so the font comes first

  rollLabels()
  // Each scene hands the next one the shape it opens through: a strip of tape, a film frame, a watch face, a zero.
  const opening = addScene('dive', dive)
  addScene('lineup', tools => lineup({ ...tools, band: opening.band }))
  addScene('split', split)
  addScene('polo', polo)
  addScene('flip', flip)
  const cinema = addScene('film', film)
  const album = addScene('pictures', tools => pictures({ ...tools, frameOf: cinema.centre }))
  const counter = addScene('story', tools => story({ ...tools, watch: album.watch }))
  addScene('wheel', tools => wheel({ ...tools, zero: counter.zero, ground: () => scenes.get('foot').ground() }))
  addScene('foot', foot)
  startScenes()
  const world = opening.load() // the 3D parts are built behind the loader, where a slow frame does not show

  initDeck(); initCursor(); initMagnets()
  const hold = { motion: true, pause: () => lenis.stop(), resume: () => lenis.start() }
  const jump = (name, stop) => goTo(name === 'play' ? 0 : place(name, stop))
  initInsert({ ...hold, jump })
  const card = initJcard(hold)

  $$('a[href^="#"]:not([data-jump])').forEach(a => a.addEventListener('click', e => {
    e.preventDefault()
    const to = PLACES[a.hash.slice(1)]
    to ? jump(...to) : goTo(0)
    if (a.classList.contains('skip')) $('.cap__name a').focus({ preventScroll: true })
  }))
  $('[data-rewind]').addEventListener('click', rewind)

  // Tabbing to something in another scene brings that scene on stage
  document.addEventListener('focusin', e => {
    const section = e.target.closest('.scene')
    if (!section || !e.target.matches(':focus-visible')) return
    const name = section.dataset.scene, part = e.target.closest('.station, .pcol')
    const y = place(name, part ? [...part.parentElement.children].indexOf(part) : 0)
    if (Math.abs(y - lenis.scroll) > innerHeight * .4) lenis.scrollTo(y, { duration: .9, force: true })
  })

  const track = card.fromHash(), start = PLACES[location.hash.slice(1)]
  lenis.stop()
  if (start) lenis.scrollTo(place(...start), { immediate: true, force: true })
  // the cover is worth waiting for, the 3D parts only for a moment
  runLoader(Promise.race([Promise.all([cover, Promise.race([world, wait(2200)])]), wait(4500)])).then(() => {
    if (!start) opening.intro()
    lenis.start()
    if (track) card.open(track)
  })
  if (import.meta.env.DEV) window.__calista = { lenis, scenes, place, when: scene.when, goTo, card }
}

/** No scroll effects, no autoplay: just the content, with a working menu and product cards. */
async function still() {
  const { fillRim } = await import('./scenes/wheel-disc.js')
  fillRim($('.disc__rim'))
  initInsert({ motion: false })
  const card = initJcard({ motion: false })
  for (const v of $$('.fcol video')) { v.src = asset(v.dataset.src); v.controls = true }
  $('.film__cols').removeAttribute('aria-hidden')
  const track = card.fromHash()
  if (track) card.open(track)
}
