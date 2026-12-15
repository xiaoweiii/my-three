import * as T from 'three'
import { box, mesh, shell } from '../shared/shapes'
import { texture } from '../shared/finish'

export function sailboat() {
  const boat = new T.Group()
  const hull = new T.MeshPhongMaterial({ color: 0x13203c, side: T.DoubleSide })
  shell(
    boat,
    hull,
    [
      [-1.46, 0.32, 0.1, 0.16],
      [-1.26, 0.4, 0.21, 0.08],
      [0, 0.46, 0.27, 0.04],
      [0.84, 0.34, 0.21, 0.13],
      [1.66, 0.005, 0.05, 0.38],
    ],
    0.53,
  )
  shell(
    boat,
    0xfbc37e,
    [
      [-1.47, 0.35, 0.023, 0.25],
      [-1, 0.418, 0.025, 0.26],
      [0, 0.455, 0.03, 0.27],
      [0.84, 0.34, 0.026, 0.31],
      [1.66, 0.005, 0.02, 0.39],
    ],
    0.45,
  )
  const mast = 0x322534
  box(boat, mast, [0.043, 3.5, 0.043], 0, 1.97, 0.09)
  box(boat, mast, [0.04, 0.045, 1.42], 0, 0.72, -0.65)
  box(boat, 0xf5ddba, [0.53, 0.21, 0.86], 0, 0.35, -0.12)
  box(boat, 0x281d34, [0.55, 0.09, 0.68], 0, 0.387, -0.12)
  box(boat, mast, [0.62, 0.05, 0.86], 0, 0.48, -0.12)
  const fabric = texture(512, 512, (ctx) => {
    ctx.fillStyle = '#ffe8bb'
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#dd6037'
    ctx.fillRect(0, 390, 512, 37)
    ctx.fillRect(0, 440, 512, 13)
    ctx.fillStyle = '#67331555'
    for (let i = 0; i < 512; i += 64) ctx.fillRect(0, i, 512, 2)
  })
  function sail(start: number, end: number, bottom: number, top: number) {
    const geometry = new T.PlaneGeometry(1, 1, 20, 16)
    const pos = geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5,
        v = pos.getY(i) + 0.5
      const span = Math.pow(1 - v, 0.84)
      pos.setXYZ(
        i,
        0.29 * Math.sin(u * Math.PI) * span,
        bottom + v * (top - bottom),
        start + u * (end - start) * span,
      )
    }
    geometry.computeVertexNormals()
    mesh(boat, geometry, new T.MeshPhongMaterial({ map: fabric, side: T.DoubleSide, emissive: 0x69371a }))
  }
  sail(0.03, -1.33, 0.77, 3.6)
  sail(0.22, 1.55, 0.61, 3.25)
  const rigging = new T.LineBasicMaterial({ color: mast })
  for (const z of [1.66, -1.48]) {
    const points = [new T.Vector3(0, 3.7, 0.09), new T.Vector3(0, 0.33, z)]
    boat.add(new T.Line(new T.BufferGeometry().setFromPoints(points), rigging))
  }
  return boat
}
