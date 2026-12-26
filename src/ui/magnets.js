import { gsap } from 'gsap'
import { $$, finePointer } from '../lib/util.js'

/** Buttons lean towards the pointer and spring back. Uses `translate`, so it never fights with scroll animation. */
export function initMagnets(scope = document) {
  if (!finePointer.matches) return
  for (const el of $$('[data-magnetic]', scope)) {
    const at = { x: 0, y: 0 }, draw = () => { el.style.translate = `${at.x}px ${at.y}px` }
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), reach = el.classList.contains('btn') ? .28 : .36
      gsap.to(at, { x: (e.clientX - (r.left - at.x) - r.width / 2) * reach, y: (e.clientY - (r.top - at.y) - r.height / 2) * reach, duration: .5, ease: 'power3.out', overwrite: true, onUpdate: draw })
    })
    el.addEventListener('pointerleave', () => gsap.to(at, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, .38)', overwrite: true, onUpdate: draw }))
  }
}
