import { CanvasTexture, Color, Group, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, ACESFilmicToneMapping, DirectionalLight } from 'three'
import { makeStudio } from './studio.js'
import { makeCassette, HUB, FACE } from './cassette.js'
import { makeRibbon } from './ribbon.js'
import { FOV, LENS } from './lens.js'
import { asset, view, clamp, lerp } from '../lib/util.js'


const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

/** One renderer for both 3D moments. It is moved to whichever scene is playing. */
export async function createGL() {
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12

  await Promise.all(['900 40px Archivo', 'italic 900 40px Archivo', 'italic 400 40px Bodoni'].map(f => document.fonts.load(f, 'Aa09')))
  // the still on side B: the three film columns, side by side
  const stills = await Promise.all(['a', 'b', 'c'].map(k => loadImage(asset(`img/film/${k}.avif`))))
  const sheet = document.createElement('canvas'); sheet.width = 1620; sheet.height = 960
  stills.forEach((img, i) => sheet.getContext('2d').drawImage(img, i * 540, 0, 540, 960))
  const picture = new CanvasTexture(sheet); picture.colorSpace = SRGBColorSpace; picture.anisotropy = 8

  const scene = new Scene()
  scene.environment = makeStudio(renderer)
  const key = new DirectionalLight('#fff1e0', 1.6); key.position.set(-40, 90, 120); scene.add(key)
  const camera = new PerspectiveCamera(FOV, 1, 1, 2000)
  const cassette = makeCassette({ picture })
  const pivot = new Group(); pivot.add(cassette.group); scene.add(pivot)
  const ribbon = makeRibbon(); scene.add(ribbon.group)

  let w = 0, h = 0
  function size() {
    if (w === view.w && h === view.h) return
    w = view.w; h = view.h
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.6 : 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
  }
  function lens(z, near) { camera.position.set(0, 0, z); camera.near = near; camera.far = Math.max(600, z + 400); camera.updateProjectionMatrix() }

  // Compile the shaders and hand over the textures, one per frame, while nobody is looking:
  // otherwise the first frame that shows the cassette or the tape is a very slow one.
  const nextFrame = () => new Promise(requestAnimationFrame)
  size(); lens(200, 1); cassette.play(0, 0); ribbon.shape(0, 0, 0)
  await renderer.compileAsync(scene, camera)
  const textures = new Set()
  scene.traverse(o => { for (const v of Object.values(o.material ?? {})) if (v?.isTexture) textures.add(v) })
  for (const t of textures) { await nextFrame(); renderer.initTexture(t) }
  await nextFrame()
  renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1)
  renderer.render(scene, camera) // a single pixel is enough
  renderer.setScissorTest(false)

  return {
    canvas,
    mount(el) { if (canvas.parentNode !== el) el.append(canvas) },

    /** Through the cassette's right-hand hub and into the tape behind it. */
    dive({ distance, x, y, roll, tilt, angle, played, tape, pull, phase, run, spread }) {
      size()
      const showCassette = distance > -12
      pivot.visible = showCassette
      if (showCassette) {
        cassette.group.position.set(-HUB.x, -HUB.y, -FACE)
        pivot.rotation.set(tilt * .5, tilt, roll)
        pivot.position.set(x, y, 0) // where the hub sits, in millimetres off the lens axis
        cassette.play(angle, played)
      }
      ribbon.group.visible = tape > .001
      if (tape > .001) {
        ribbon.opacity = tape
        ribbon.group.position.set(0, 0, -210)
        const s = lerp(Math.min(1, view.w / view.h / 1.25), 1, .35) * spread
        ribbon.group.scale.setScalar(s)
        ribbon.group.rotation.set(0, 0, (1 - pull) * .1)
        ribbon.shape(phase, pull, run)
      }
      lens(distance, clamp(distance * .02, .4, 12))
      renderer.render(scene, camera)
    },
    /** Height of the pulled-tight tape on screen, as a share of the stage. */
    bandHeight(distance, spread) { const s = lerp(Math.min(1, view.w / view.h / 1.25), 1, .35) * spread; return ribbon.width * s / ((distance + 210) * LENS) },

    /** The label close-up, the pull back, the turn, and into the picture on side B. */
    flip({ z, x, y, turn, lean, roll, angle, played }) {
      size()
      ribbon.group.visible = false
      pivot.visible = true
      cassette.group.position.set(0, 0, 0)
      pivot.position.set(x, y, 0)
      pivot.rotation.set(lean, turn, roll)
      cassette.play(angle, played)
      lens(z, clamp((z - FACE) * .1, .3, 20))
      renderer.render(scene, camera)
    },
    /** Camera distance from the label at which a block covers the whole stage. */
    cover: (bw, bh) => Math.min(bh / LENS, bw / (LENS * (view.w / view.h))) + FACE + .1,
    still: cassette.still,
  }
}
