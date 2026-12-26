import { view } from '../lib/util.js'

/* The 3D camera's lens, kept apart from three.js so the page can line up
   photographs with the 3D cassette before the 3D code has even loaded. */
export const FOV = 32
export const LENS = 2 * Math.tan(FOV / 2 * Math.PI / 180) // visible height at distance 1

/** Distance at which one millimetre covers a given number of pixels. */
export const distanceFor = pxPerMm => view.h / (LENS * pxPerMm)

/** Width to height of the colour bars printed on side A, and of the film still on side B. */
export const BARS = 1.6, STILL = 27 / 16

let gl
/** Load the 3D world once, on demand. Resolves to null where WebGL is not available; every scene works without it. */
export function loadGL() {
  return gl ??= import('./index.js').then(m => m.createGL()).catch(error => { console.info('3D is off:', error.message); document.documentElement.classList.add('no-gl'); return null })
}
