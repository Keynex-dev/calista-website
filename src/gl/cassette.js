import { CanvasTexture, CylinderGeometry, BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, PlaneGeometry, RingGeometry, Shape, ShapeGeometry, SRGBColorSpace } from 'three'

/* All sizes in millimetres, from a real compact cassette. */
const W = 100.4, H = 63.8
export const HUB = { x: 21.25, y: 3 }
const LABEL = { x: 0, y: 5.5, w: 88, h: 45 }              // centre and size on the shell
export const BLOCK = { x: 31.4, y: 19.4, w: 19.2, h: 12 }  // colour bars (side A) and picture (side B)
export const FACE = 4.62                                   // how far the label sits from the middle
const PX = 24                                              // label texture pixels per millimetre

const MARK = [[0, -54.6], [56.4, -23], [75.4, -33.5], [75.4, -45.6], [114, -45.6], [114, -10.9], [95.8, 0], [114, 10.9], [114, 45.6], [75.4, 45.6], [75.4, 33.5], [56.4, 23], [0, 54.6], [-56.4, 23], [-75.4, 33.5], [-75.4, 45.6], [-114, 45.6], [-114, 10.9], [-95.8, 0], [-114, -10.9], [-114, -45.6], [-75.4, -45.6], [-75.4, -33.5], [-56.4, -23]]

function roundRect(w, h, r, P = Shape, cx = 0, cy = 0) {
  const s = new P(), x = cx - w / 2, y = cy - h / 2
  s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
const circle = (r, x, y) => { const p = new Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p }

/** The printed paper label. Side A is cream, side B is the colour of the film. */
function labelTexture(side) {
  const c = document.createElement('canvas')
  c.width = LABEL.w * PX; c.height = LABEL.h * PX
  const g = c.getContext('2d'), a = side === 'A'
  const paper = a ? '#f1e6d6' : '#1c272b', ink = a ? '#17110d' : '#e9e3d8', strip = a ? '#e9803a' : '#93a3a7'
  g.scale(PX, PX)
  g.fillStyle = paper; g.fillRect(0, 0, LABEL.w, LABEL.h)
  g.fillStyle = strip; g.fillRect(0, 40.2, LABEL.w, 4.8)
  const sans = (size, weight = 600, stretch = 'expanded') => { g.font = `${weight} ${size}px Archivo`; if ('fontStretch' in g) g.fontStretch = stretch }
  g.fillStyle = ink; g.textBaseline = 'alphabetic'
  sans(16, 900); g.fillText(side, 2.6, 14.4)
  sans(2.7, 700); g.fillText('Volume 01', 20, 5)
  g.font = 'italic 400 8.3px Bodoni'; if ('fontStretch' in g) g.fontStretch = 'normal'
  g.fillText(a ? '90’s Culture' : 'the people', 19.6, 13.2)
  // mark and name, bottom left
  g.save(); g.translate(8, 36.9); g.scale(.0415, .0415); g.beginPath()
  MARK.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath()
  g.moveTo(0, -10.2); g.lineTo(-16.6, 0); g.lineTo(0, 10.2); g.lineTo(16.6, 0); g.closePath(); g.fill('evenodd'); g.restore()
  sans(3.5, 900); g.fillText('CALISTA', 14.2, 38.2)
  sans(2.5, 600, 'normal'); g.textAlign = 'right'; g.fillText(a ? 'Seven tracks, Colombo' : 'Film, pictures, story.', 85.4, 38)
  g.fillStyle = '#17110d'; g.textAlign = 'left'; sans(2.5, 700); g.fillText(a ? 'Side A, the clothes' : 'Side B, the people', 2.8, 43.5)
  g.textAlign = 'right'; g.fillText('Play it loud', 85.4, 43.5)
  // paper grain, so it never looks like a flat vector
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = a ? .05 : .07
  for (let i = 0; i < 5200; i++) { g.fillStyle = i & 1 ? '#000' : '#fff'; g.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 7, 1) }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8
  return t
}

/** Wound tape: fine rings with the hourglass shine that tape has under a lamp. */
function packTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const g = c.getContext('2d'); g.translate(512, 512)
  g.fillStyle = '#2a1812'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill()
  for (let r = 180; r < 512; r += 1.6) { g.strokeStyle = `rgba(${r % 3 < 1 ? '120,78,58' : '12,6,4'},${.1 + Math.random() * .16})`; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  const shine = g.createConicGradient(.5, 0, 0)
  for (const [at, v] of [[0, 0], [.08, .42], [.16, 0], [.46, 0], [.56, .5], [.66, 0], [1, 0]]) shine.addColorStop(at, `rgba(255,214,184,${v})`)
  g.fillStyle = shine; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill()
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8
  return t
}

export function makeCassette({ picture }) {
  const group = new Group()
  const smoke = new MeshPhysicalMaterial({ color: '#2b2420', transparent: true, opacity: .5, roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.15 })
  const smokeIn = new MeshPhysicalMaterial({ color: '#1a1512', transparent: true, opacity: .42, roughness: .3, envMapIntensity: .6, depthWrite: false })
  const white = new MeshStandardMaterial({ color: '#ece4d8', roughness: .42, envMapIntensity: .85 })
  const steel = new MeshStandardMaterial({ color: '#c9c1b6', roughness: .28, metalness: .95 })
  const dark = new MeshStandardMaterial({ color: '#0d0a08', roughness: .6 })
  const add = (geometry, material, x = 0, y = 0, z = 0, order = 0) => { const m = new Mesh(geometry, material); m.position.set(x, y, z); m.renderOrder = order; group.add(m); return m }

  // shell: two plates and the wall between them
  const plate = roundRect(W, H, 3.2); plate.holes.push(roundRect(55, 16.4, 8.1, Path, 0, HUB.y))
  const plateGeo = new ExtrudeGeometry(plate, { depth: 1, bevelEnabled: true, bevelSize: .35, bevelThickness: .35, bevelOffset: -.35, bevelSegments: 2, curveSegments: 40 })
  add(plateGeo, smoke, 0, 0, 3.1, 6)
  add(plateGeo, smoke, 0, 0, -4.1, 1)
  // the clear window over the reels
  const pane = roundRect(55.4, 16.8, 8.3, Shape, 0, HUB.y); pane.holes.push(circle(5.6, -HUB.x, HUB.y), circle(5.6, HUB.x, HUB.y))
  const glass = new MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .1, roughness: .05, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false })
  const paneGeo = new ShapeGeometry(pane, 40); add(paneGeo, glass, 0, 0, 4.3, 6); add(paneGeo, glass, 0, 0, -4.3, 1).rotation.y = Math.PI
  const wall = roundRect(W - .4, H - .4, 3); wall.holes.push(roundRect(W - 4, H - 4, 2, Path))
  add(new ExtrudeGeometry(wall, { depth: 6.4, bevelEnabled: false, curveSegments: 16 }), smokeIn, 0, 0, -3.2, 2)
  // the thick part at the tape edge
  const hump = new Shape(); hump.moveTo(-33, -31.6).lineTo(33, -31.6).lineTo(30.6, -18).lineTo(-30.6, -18).closePath()
  const humpGeo = new ExtrudeGeometry(hump, { depth: 1.4, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelOffset: -.4, bevelSegments: 2 })
  add(humpGeo, smoke, 0, 0, 4.4, 8)
  add(humpGeo, smoke, 0, 0, -6.2, 1)

  // tape: two packs, the run past the head, two rollers
  const packMat = new MeshStandardMaterial({ map: packTexture(), roughness: .38, metalness: .25 })
  const packs = [-1, 1].map(side => {
    const g = new Group(); g.position.set(side * HUB.x, HUB.y, 0)
    for (const f of [1, -1]) { const m = new Mesh(new RingGeometry(.42, 1, 72, 1), packMat); m.position.z = f * 1.9; if (f < 0) m.rotation.y = Math.PI; m.renderOrder = 3; g.add(m) }
    group.add(g); return g
  })
  const tape = new MeshStandardMaterial({ color: '#3a2219', roughness: .3, metalness: .3 })
  const run = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1), m = add(new BoxGeometry(len, .3, 3.8), tape, (x1 + x2) / 2, (y1 + y2) / 2, 0, 3); m.rotation.z = Math.atan2(y2 - y1, x2 - x1) }
  run(-43.6, -4, -45, -24); run(-42, -28.6, 42, -28.6); run(45, -24, 43.2, -2)
  for (const x of [-42.4, 42.4]) { const r = add(new CylinderGeometry(3.2, 3.2, 5, 28), white, x, -25.6, 0, 3); r.rotation.x = Math.PI / 2 }

  // hubs, with the six teeth a pencil fits into
  const hubs = [-1, 1].map(side => {
    const s = new Shape(); s.absarc(0, 0, 10.8, 0, Math.PI * 2, false)
    const hole = new Path(), R = 5.3, tooth = 2, half = .21
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, p = (r, o) => [Math.cos(a + o) * r, Math.sin(a + o) * r]
      i ? hole.lineTo(...p(R, -half)) : hole.moveTo(...p(R, -half))
      hole.lineTo(...p(R - tooth, -half * 1.35)); hole.lineTo(...p(R - tooth, half * 1.35)); hole.lineTo(...p(R, half))
      for (let k = 1; k < 6; k++) hole.lineTo(...p(R, half + (Math.PI / 3 - 2 * half) * k / 6))
    }
    hole.closePath(); s.holes.push(hole)
    const g = new Group(); g.position.set(side * HUB.x, HUB.y, 0)
    const ring = new Mesh(new ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: true, bevelSize: .22, bevelThickness: .25, bevelOffset: -.22, bevelSegments: 2, curveSegments: 48 }), white); ring.position.z = -2.6; ring.renderOrder = 4; g.add(ring)
    // a small notch in each ring makes the turning visible
    for (const f of [1, -1]) for (let i = 0; i < 3; i++) { const n = new Mesh(new BoxGeometry(1.5, 3, .1), dark); const a = i * Math.PI * 2 / 3 + .5; n.position.set(Math.cos(a) * 8.6, Math.sin(a) * 8.6, f * 2.9); n.rotation.z = a - Math.PI / 2; n.scale.set(.5, .8, 1); n.renderOrder = 5; g.add(n) }
    group.add(g); return g
  })

  // screws
  for (const [x, y] of [[-45.6, 27.4], [45.6, 27.4], [-45.6, -27.4], [45.6, -27.4], [0, -24.6]]) for (const f of [1, -1]) {
    const z = f * (y === -24.6 ? 6.3 : 4.5)
    const s = add(new CylinderGeometry(1.9, 1.9, .5, 24), steel, x, y, z, 9); s.rotation.x = Math.PI / 2
    for (const r of [.4, .4 + Math.PI / 2]) { const slot = add(new BoxGeometry(2.5, .5, .12), dark, x, y, z + f * .26, 9); slot.rotation.z = r + x }
  }

  // labels
  const sheet = roundRect(LABEL.w, LABEL.h, 2.2)
  const windowHole = roundRect(56, 17.4, 8.6, Path, 0, HUB.y - LABEL.y); sheet.holes.push(windowHole)
  const sheetGeo = new ShapeGeometry(sheet, 24), uv = sheetGeo.attributes.uv, pos = sheetGeo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / LABEL.w + .5, pos.getY(i) / LABEL.h + .5)
  const faces = {}
  for (const side of ['A', 'B']) {
    const face = new Group(); if (side === 'B') face.rotation.y = Math.PI
    const m = new Mesh(sheetGeo, new MeshStandardMaterial({ map: labelTexture(side), roughness: .72, envMapIntensity: .7 })); m.position.set(LABEL.x, LABEL.y, FACE); m.renderOrder = 7
    face.add(m); group.add(face); faces[side] = face
  }
  // side A: four bars in the four polo colours. Side B: a still of the film. Both are flat light, so they can match the page exactly.
  const bars = ['#f4eadd', '#a9d5dc', '#eccfb9', '#1b1814'].map((color, i) => {
    const m = new Mesh(new PlaneGeometry(BLOCK.w / 4, BLOCK.h), new MeshBasicMaterial({ color, toneMapped: false })); m.position.set(BLOCK.x + (i - 1.5) * BLOCK.w / 4, BLOCK.y, FACE + .1); m.renderOrder = 8; faces.A.add(m); return m
  })
  const still = new Mesh(new PlaneGeometry(BLOCK.h * 27 / 16, BLOCK.h), new MeshBasicMaterial({ map: picture, toneMapped: false })); still.position.set(BLOCK.x - .6, BLOCK.y, FACE + .1); still.renderOrder = 8; faces.B.add(still)

  return {
    group, bars,
    still: { x: BLOCK.x - .6, y: BLOCK.y, w: BLOCK.h * 27 / 16, h: BLOCK.h },
    /** angle turns the reels, played (0–1) moves tape from the left pack to the right one */
    play(angle, played) {
      const r = v => Math.sqrt(11.6 ** 2 + (23.5 ** 2 - 11.6 ** 2) * v)
      packs[0].scale.set(r(1 - played), r(1 - played), 1); packs[1].scale.set(r(played), r(played), 1)
      packs[0].rotation.z = hubs[0].rotation.z = -angle * .8
      packs[1].rotation.z = hubs[1].rotation.z = -angle
    },
  }
}
