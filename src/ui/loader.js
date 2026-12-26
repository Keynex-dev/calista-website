import { gsap } from 'gsap'
import { $, root } from '../lib/util.js'

/** The mark fills while the cover loads (in CSS); then the camera falls through its diamond into the page. */
export function runLoader(ready) {
  const loader = $('.loader'), zoom = $('.loader__zoom'), veil = $('.loader__veil'), lid = $('.loader__lid')
  const again = sessionStorage.getItem('played')
  sessionStorage.setItem('played', '1')

  return Promise.all([ready, new Promise(r => setTimeout(r, again ? 250 : 950))]).then(() => new Promise(done => {
    const box = $('.loader__art').getBoundingClientRect(), unit = Math.max(box.width, box.height) / 1000
    // how far to go until the diamond (16.6 x 10.2) holds the whole screen
    const far = (box.width / 2 / 16.6 + box.height / 2 / 10.2) / unit * 1.04
    const s = { p: 0 }
    veil.animate([{ transform: getComputedStyle(veil).transform }, { transform: 'translateX(101%)' }], { duration: 350, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' })
    gsap.timeline({ delay: .3, onComplete: () => loader.remove() })
      .to(lid, { scale: 0, transformOrigin: '50% 50%', duration: .45, ease: 'power3.in' })
      .add(() => { root.classList.remove('is-loading'); done() }, '-=.12')
      .to(s, { p: 1, duration: 1.55, ease: 'power2.inOut', onStart: () => veil.remove(), onUpdate: () => zoom.setAttribute('transform', `scale(${Math.exp(s.p * Math.log(far))})`) }, '-=.2')
  }))
}
