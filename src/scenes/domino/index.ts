import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mesh } from '../shared/shapes'
import type { SceneFactory } from '../types'
import { simulation, width, height, depth, step } from './physics'

export const createScene: SceneFactory = (scene) => {
  const sun = new T.DirectionalLight(0xfff8ec, 3.5)
  sun.position.set(-5, 9, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 28 })
  sun.shadow.normalBias = 0.012
  const rim = new T.DirectionalLight(0x94dfff, 2.4)
  rim.position.set(3, 4, -6)
  scene.add(sun, rim, new T.HemisphereLight(0xf4faff, 0x776b99, 1.65))
  scene.background = new T.Color(0x101628)
  const ground = mesh(scene, new T.CylinderGeometry(7.6, 7.7, 0.38, 128), 0x22283c, 0, -0.19, 0)
  ground.receiveShadow = true
  for (const r of [7.32, 7.38]) {
    mesh(scene, new T.TorusGeometry(r, 0.014, 6, 160), 0xa2cdea).rotation.x = Math.PI / 2
  }
  let spiral = true,
    started = false,
    remainder = 0
  let sim = simulation(spiral)
  const tiles = new T.InstancedMesh(
    new RoundedBoxGeometry(width, height, depth, 3, 0.052),
    new T.MeshStandardMaterial({ roughness: 0.27, metalness: 0.1 }),
    100,
  )
  tiles.castShadow = tiles.receiveShadow = true
  tiles.frustumCulled = false
  scene.add(tiles)
  const tile = new T.Object3D()
  function arrange() {
    tiles.count = sim.bodies.length
    for (let i = 0; i < tiles.count; i++) {
      tiles.setColorAt(i, new T.Color().setHSL((0.02 + (i / tiles.count) * 0.88) % 1, 0.88, 0.54))
    }
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true
  }
  arrange()
  function reset() {
    sim.world.free()
    sim = simulation(spiral)
    started = false
    remainder = 0
    arrange()
  }
  return {
    eye: [4, 10, 15],
    target: [0, 0.35, 0],
    distance: [4, 30],
    maxPolarAngle: 1.52,
    aces: true,
    shadows: true,
    actions: [
      {
        label: '推倒',
        resume: true,
        run() {
          if (started) reset()
          sim.push()
          started = true
        },
      },
      { label: '重排', run: reset },
      ...['螺旋', '折返'].map((label, i) => ({
        label,
        active: () => spiral === (i === 0),
        run() {
          spiral = i === 0
          reset()
        },
      })),
    ],
    update(_, dt) {
      // 每帧可能进行多次固定步长模拟，避免倍速和低帧率改变碰撞结果。
      if (started) remainder += dt
      while (remainder >= step) {
        sim.world.step()
        remainder -= step
      }
      sim.bodies.forEach((b, i) => {
        tile.position.copy(b.translation())
        tile.quaternion.copy(b.rotation())
        tile.updateMatrix()
        tiles.setMatrixAt(i, tile.matrix)
      })
      tiles.instanceMatrix.needsUpdate = true
    },
    dispose() {
      sim.world.free()
    },
  }
}
