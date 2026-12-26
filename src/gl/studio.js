import { BackSide, BoxGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from 'three'

/** A dark photo studio with a few softboxes. It is only ever seen as reflections in the plastic and the tape. */
export function makeStudio(renderer) {
  const room = new Scene()
  room.add(new Mesh(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: '#0d0a08', side: BackSide })))
  const softbox = (w, h, x, y, z, color, power) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }))
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  softbox(16, 3.2, 0, 10, 3, '#fff0de', 8)      // overhead
  softbox(1.6, 15, -10.5, 1, 4, '#ffcfa0', 6.5) // warm strip, left
  softbox(1, 15, 10.5, 0, 5.5, '#dcebff', 6)    // cool strip, right
  softbox(3, 3, 3.5, 4.5, 10.5, '#ffffff', 2.4) // small key light by the camera
  softbox(20, 4, 0, -10.5, 4, '#a8745a', 1.1)   // bounce from the floor
  const pmrem = new PMREMGenerator(renderer)
  const texture = pmrem.fromScene(room, .025).texture
  pmrem.dispose()
  return texture
}
