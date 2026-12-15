import * as T from 'three'
import type { TrainAssets } from '../shared/assets'
import { instances, mesh, type Instance } from '../shared/shapes'

export const period = 480
const frequency = (2 * Math.PI) / period
export const trackX = (z: number) => 21 * Math.cos(z * frequency)
const slope = (z: number) => -21 * frequency * Math.sin(z * frequency)
export const heading = (z: number) => Math.atan(slope(z))

// 以切线为方向分段铺设轨道。每组桥墩和枕木都共享一个实例化网格。
export const trainScale = 1.14
export function viaduct(parent: T.Group, neon: boolean, assets?: TrainAssets) {
  const concrete = assets?.bridge
  const ballast: Instance[] = []
  const structure: Instance[] = []
  const wire = concrete ? 5.46 : 5.98
  const gauge = concrete ? 0.75 * trainScale : 1.06
  const parts: Instance[] = []
  function piece(
    z: number,
    x: number,
    y: number,
    width: number,
    height: number,
    length: number,
    color: T.ColorRepresentation,
    batch = parts,
  ) {
    const yaw = heading(z)
    batch.push({
      position: [trackX(z) + x * Math.cos(yaw), y, z - x * Math.sin(yaw)],
      size: [width, height, length / Math.cos(yaw)],
      color,
      yaw,
    })
  }
  for (let z = -period / 2; z < period / 2; z += 0.8) {
    piece(z, 0, -0.25, 3.24, 0.16, 0.3, 0x544745)
  }
  for (let z = -period / 2; z < period / 2; z += 2) {
    piece(z, 0, -0.8, 5.6, 1, 2.04, 0x9da6af, concrete ? structure : parts)
    piece(z, 0, -1.75, 4.75, 0.99, 2.04, 0x727e91, concrete ? structure : parts)
    piece(z, 0, -0.33, 3.76, 0.12, 2.04, concrete ? 0xe7e3df : 0x555662, concrete ? ballast : parts)
    for (const s of [-1, 1]) {
      piece(z, s * gauge, -0.085, 0.15, 0.17, 2.02, 0xbac2d2)
      piece(z, s * 2.66, -0.17, 0.28, 0.49, 2.04, 0xc9d6df, concrete ? structure : parts)
      piece(z, s * 2.64, 0.43, 0.075, 0.075, 2.04, 0x657789)
      piece(z, s * 2.64, 0.25, 0.064, 0.39, 0.064, 0x657789)
    }
    if (z % 24 === 0) {
      piece(z, 0, -8, 2.6, 13, 2.3, 0x9aabba, concrete ? structure : parts)
      piece(z, 0, -11, 3.14, 0.17, 2.86, 0x7edbe2)
      piece(z, 0, -11, 2.85, 0.22, 2.53, 0x1d768b)
      piece(z, 0, -2.6, 4.3, 1.4, 2.8, 0x8d9ba9, concrete ? structure : parts)
    }
    if (z % 40 === 0) {
      piece(z, 2.42, 3.1, 0.19, 6.8, 0.19, 0x4d5968)
      piece(z, 1, wire + 0.07, 3.1, 0.14, 0.14, 0x485567)
    }
    piece(z, 0, wire, 0.034, 0.034, 2.03, 0x384154)
  }
  const bridge = instances(parent, new T.BoxGeometry(), parts)
  if (assets) {
    const bed = instances(parent, new T.BoxGeometry(), ballast)
    bed.material.map = assets.gravel
    bed.receiveShadow = true
    const pillars = instances(parent, new T.BoxGeometry(), structure, assets.bridge)
    pillars.receiveShadow = bridge.receiveShadow = true
  }
  if (neon) {
    bridge.material.color.set(0x565375)
    parts.length = 0
    for (let z = -240; z < 240; z += 2) {
      for (const sign of [-1, 1]) {
        piece(z, sign * 2.81, -0.56, 0.065, 0.08, 2.035, 0x24f5ff)
        piece(z, sign * 2.65, 0.48, 0.077, 0.05, 1.69, 0xfe377d)
        if (z % 24 === 0) piece(z, sign * 1.31, -6, 0.056, 5.6, 0.12, 0xcf37ff)
      }
    }
    instances(parent, new T.BoxGeometry(), parts, new T.MeshBasicMaterial())
  }
  const shadow = new T.MeshBasicMaterial({
    color: 0x073960,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
  const points = []
  for (let z = -period / 2; z <= period / 2; z += 2) {
    points.push(new T.Vector3(trackX(z) + 4.2, -10.87, z))
  }
  const strip = new T.PlaneGeometry(6, period, 1, points.length - 1)
  points.forEach(({ x, y, z }, i) => {
    strip.attributes.position.setXYZ(2 * i, x - 3, y, z)
    strip.attributes.position.setXYZ(2 * i + 1, x + 3, y, z)
  })
  mesh(parent, strip, shadow)
}
