import { BufferAttribute, BufferGeometry, CanvasTexture, BackSide, FrontSide, Group, Mesh, MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'

const SEGMENTS = 420, WIDTH = 17

/** The manifesto, printed on the tape itself. */
function print() {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#3a221a'; g.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i & 1 ? '255,205,175' : '0,0,0'},${Math.random() * .045})`; g.fillRect(0, Math.random() * 256, 4096, 1 + Math.random() * 2) }
  g.fillStyle = '#f4eadd'; g.textBaseline = 'alphabetic'
  g.font = 'italic 900 178px Archivo'; if ('fontStretch' in g) g.fontStretch = 'expanded'
  const text = ['Raised on rewind', 'Cut for right now']
  let x = 60
  const room = (4096 - 120) / 2
  for (const t of text) { const w = g.measureText(t).width, k = Math.min(1, (room - 150) / w); g.save(); g.translate(x, 189); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); g.fillStyle = '#f0914b'; g.beginPath(); const cx = x + w * k + 78; g.moveTo(cx - 44, 128); g.lineTo(cx, 101); g.lineTo(cx + 44, 128); g.lineTo(cx, 155); g.fill(); g.fillStyle = '#f4eadd'; x += room + 60 }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = 16
  return t
}

/** A length of tape that loops through space and can be pulled straight. */
export function makeRibbon() {
  const n = SEGMENTS + 1, group = new Group()
  const position = new BufferAttribute(new Float32Array(n * 2 * 3), 3), normal = new BufferAttribute(new Float32Array(n * 2 * 3), 3), uv = new BufferAttribute(new Float32Array(n * 2 * 2), 2)
  const index = []
  for (let i = 0; i < SEGMENTS; i++) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', position); geometry.setAttribute('normal', normal); geometry.setAttribute('uv', uv); geometry.setIndex(index)
  const map = print()
  const base = { transparent: true, roughness: .3, metalness: .28, clearcoat: .9, clearcoatRoughness: .18, envMapIntensity: 1.5 }
  const front = new Mesh(geometry, new MeshPhysicalMaterial({ ...base, map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .2, side: FrontSide }))
  const back = new Mesh(geometry, new MeshPhysicalMaterial({ ...base, color: '#2a1610', side: BackSide }))
  front.frustumCulled = back.frustumCulled = false
  group.add(front, back)

  const P = Array.from({ length: n }, () => new Vector3()), T = new Vector3(), W = new Vector3(), N = new Vector3(), up = new Vector3(), carry = new Vector3()
  return {
    group, width: WIDTH,
    set opacity(v) { front.material.opacity = back.material.opacity = v },
    /** phase slides the loops along, pull (0–1) draws the tape tight, run moves the print */
    shape(phase, pull, run) {
      const e = pull * pull * (3 - 2 * pull)
      for (let i = 0; i < n; i++) {
        const t = i / SEGMENTS * 2 - 1, a = t * 5.1 + phase
        P[i].set(
          t * 150 + Math.sin(a) * 30 * (1 - e),
          (Math.sin(a * 1.0 + .7) * 25 + t * 26) * (1 - e),
          (Math.cos(a) * 44 - 8) * (1 - e))
      }
      let length = 0
      for (let i = 0; i < n; i++) {
        const t = i / SEGMENTS * 2 - 1, a = t * 5.1 + phase
        T.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize()
        // roll the tape around its own direction as it travels
        const roll = (Math.PI + Math.sin(a * .9 + .4) * .6) * (1 - e)
        W.copy(i ? carry : up.set(0, 1, 0)); W.addScaledVector(T, -W.dot(T)).normalize(); carry.copy(W); N.crossVectors(T, W).normalize()
        const c = Math.cos(roll), s = Math.sin(roll)
        const wx = W.x * c + N.x * s, wy = W.y * c + N.y * s, wz = W.z * c + N.z * s
        const nx = N.x * c - W.x * s, ny = N.y * c - W.y * s, nz = N.z * c - W.z * s
        if (i) length += P[i].distanceTo(P[i - 1])
        const u = length / (WIDTH * 16) - run
        for (const side of [0, 1]) {
          const k = i * 2 + side, h = (side ? 1 : -1) * WIDTH / 2
          position.setXYZ(k, P[i].x + wx * h, P[i].y + wy * h, P[i].z + wz * h)
          normal.setXYZ(k, nx, ny, nz)
          uv.setXY(k, u, side)
        }
      }
      position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true
    },
  }
}
