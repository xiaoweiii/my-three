import * as T from 'three'
import type { SceneFactory } from '../types'
import { mesh } from '../shared/shapes'
import { sky } from '../shared/sky'
import { studio } from '../shared/finish'
import { skyline } from '../shared/city'
import { airplane, importedJet } from './airplane'
import { createClouds } from './clouds'

function positionAt(time: number) {
  return new T.Vector3(1.7 * Math.sin(time * 0.57), 0.85 * Math.sin(time * 0.93), 0)
}

export const createScene: SceneFactory = async (scene, style, renderer) => {
  const assets =
    style.id === 'real'
      ? await import('../shared/assets').then(({ loadJetAssets }) => loadJetAssets(scene, renderer))
      : undefined
  const neon = style.id === 'neon'
  if (!assets) {
    sky(scene, true, neon)
    studio(scene, neon, true)
  }
  scene.fog = new T.FogExp2(neon ? 0x261653 : assets ? 0xfab691 : 0xfaa9bb, assets ? 0.0032 : 0.0036)
  const worldToJet = new T.Matrix4()
  const jet = assets ? importedJet(assets.model, worldToJet) : airplane(style)
  const city = new T.Group()
  if (neon) {
    skyline(city, true)
    scene.add(city)
    for (const z of [-480, 480]) {
      const copy = city.children[0].clone()
      copy.position.z = z
      city.add(copy)
    }
  }
  scene.add(jet)
  const fill = new T.DirectionalLight(neon ? 0xff76ce : 0xe3caff, neon ? 2.4 : assets ? 2.28 : 1.15)
  fill.position.set(2, 4, -2)
  scene.add(fill)
  const updateClouds = createClouds(scene, neon, assets?.clouds)

  // 用机翼端点在过去一段时间的位置画出两道弯曲的尾迹。
  const trails = [-1, 1].map((side) => {
    const geometry = new T.BufferGeometry()
    const positions = new T.BufferAttribute(new Float32Array(41 * 6), 3)
    const colors = [],
      indices = []
    for (let i = 0; i <= 40; i++) {
      const k = 2 * i
      colors.push(1, 0.88, 0.86, 0.55 * (1 - i / 40), 1, 0.88, 0.86, 0.55 * (1 - i / 40))
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
    geometry.setAttribute('position', positions)
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    geometry.setIndex(indices)
    const material = new T.MeshBasicMaterial({
      color: neon ? style.accent : 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mesh(scene, geometry, material).frustumCulled = false
    return { side, positions }
  })
  const wingTip = assets ? 5.81 : 6.45
  const bank = (t: number) => -0.22 - 0.31 * Math.sin(t * 0.78 + 0.5)
  function update(time: number) {
    city.position.z = ((time * 26 + 240) % 480) - 240
    jet.position.copy(positionAt(time))
    jet.rotation.z = bank(time)
    if (assets) {
      jet.updateMatrix()
      worldToJet.copy(jet.matrix).invert()
    }
    updateClouds(time)
    for (const { side, positions } of trails) {
      for (let i = 0; i <= 40; i++) {
        const t = time - i * 0.065
        const p = positionAt(t)
        const x = p.x + side * wingTip * Math.cos(bank(t))
        const y = p.y + side * wingTip * Math.sin(bank(t))
        const w = 0.045 + 0.016 * i
        positions.setXYZ(2 * i, x - w, y, (assets ? 4.46 : 3.5) + i * 0.065 * 26)
        positions.setXYZ(2 * i + 1, x + w, y, (assets ? 4.46 : 3.5) + i * 0.065 * 26)
      }
      positions.needsUpdate = true
    }
  }
  return { eye: [16, 5, -13], target: [0, 0, 0], update }
}
