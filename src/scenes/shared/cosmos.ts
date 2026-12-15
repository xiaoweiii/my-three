import * as T from 'three'
import { randomSource } from './finish'

// 将星点均匀铺在远处的球壳上，绕场景旋转也不会看到边界。
export function stars(scene: T.Scene, count = 5200) {
  const random = randomSource(739)
  const positions = [],
    colors = []
  for (let i = 0; i < count; i++) {
    const point = new T.Vector3().setFromSphericalCoords(
      160 + random() * 190,
      Math.acos(random() * 2 - 1),
      random() * Math.PI * 2,
    )
    positions.push(point.x, point.y, point.z)
    const light = 0.055 + random() ** 6 * 0.72
    colors.push(light * (0.4 + random() * 0.6), light * 0.78, light)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.PointsMaterial({
    size: 1.45,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  })
  const points = new T.Points(geometry, material)
  scene.add(points)
  return points
}
