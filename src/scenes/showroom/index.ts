import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { loadModel } from '../shared/assets'
import { box, mesh } from '../shared/shapes'
import { texture } from '../shared/finish'
import type { SceneFactory } from '../types'

function studio(scene: T.Scene, renderer: T.WebGLRenderer) {
  const room = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.035)
  scene.environment = env.texture
  scene.environmentIntensity = 0.86
  pmrem.dispose()
  room.dispose()
  scene.background = new T.Color(0x080d17)
  const rim = new T.DirectionalLight(0xa1dbff, 3)
  rim.position.set(-3, 3, -3)
  const key = new T.DirectionalLight(0xfff3ea, 2)
  key.position.set(3, 5, 3)
  scene.add(rim, key)
  const floor = new Reflector(new T.CircleGeometry(10, 128), {
    color: 0x373d49,
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.002,
  })
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const white = new T.MeshBasicMaterial({ color: 0xe5f3ff })
  const blue = new T.MeshBasicMaterial({ color: 0x5dbfff })
  const wall = new T.MeshStandardMaterial({
    color: 0x192532,
    roughness: 0.38,
    metalness: 0.72,
    side: T.BackSide,
  })
  mesh(scene, new T.CylinderGeometry(9, 9, 8, 128, 1, true), wall, 0, 4, 0)
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    const strip = box(
      scene,
      i % 5 === 0 ? white : 0x101827,
      [i % 5 === 0 ? 0.115 : 0.05, 6, 0.16],
      8.8 * Math.sin(a),
      3.45,
      8.8 * Math.cos(a),
    )
    strip.rotation.y = a
  }
  for (const [r, y, w] of [
    [3.35, 0.012, 0.009],
    [3.42, 0.012, 0.016],
    [8.8, 0.45, 0.045],
    [3.6, 4, 0.08],
    [3.8, 4, 0.022],
  ]) {
    mesh(
      scene,
      new T.TorusGeometry(r, w, 8, 160),
      r === 3.42 || r === 8.8 ? blue : white,
      0,
      y,
      0,
    ).rotation.x = Math.PI / 2
  }
  // 在反射之上叠加柔和接触阴影，轮胎和底盘保持贴地。
  const map = texture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 32, 128, 128, 128)
    g.addColorStop(0, '#000')
    g.addColorStop(0.65, '#000d')
    g.addColorStop(1, '#0000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })
  return { map, env }
}
const palette = [
  ['熔岩橙', '#ff720e'],
  ['极光蓝', '#128bff'],
  ['珍珠白', '#f1f1ec'],
  ['玫瑰红', '#c71139'],
]
export const createScene: SceneFactory = async (scene, _style, renderer) => {
  const car = await loadModel(renderer, 'supercar')
  const stand = new T.Group()
  stand.add(car)
  scene.add(stand)
  const { map, env } = studio(scene, renderer)
  const shadow = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  mesh(stand, new T.PlaneGeometry(3.35, 6.4), shadow, 0, 0.006, 0).rotation.x = -Math.PI / 2
  const paints = new Set<T.MeshStandardMaterial>()
  const lamps = new Set<T.MeshStandardMaterial>()
  car.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    for (const mat of [part.material].flat()) {
      if (mat.name === 'paint') paints.add(mat)
      if (/^light_(drl|front|rear)/.test(mat.name)) lamps.add(mat)
    }
  })
  const doors = ['door_L', 'door_R'].map((name) => car.getObjectByName(name))
  let paint = 0,
    open = false,
    angle = 0,
    turning = true,
    lit = true
  function headlights() {
    for (const mat of lamps) {
      mat.emissive.set(mat.name.startsWith('light_rear') ? 0xff1807 : 0xb8deff)
      mat.emissiveIntensity = lit ? 5 : 0
    }
  }
  paints.forEach((mat) => mat.color.set(palette[paint][1]))
  headlights()
  return {
    eye: [4.4, 1.9, 4.35],
    target: [0, 0.66, 0],
    distance: [2.8, 8],
    maxPolarAngle: 1.62,
    aces: true,
    shadows: false,
    actions: [
      ...palette.map(([label, color], i) => ({
        label,
        color,
        active: () => paint === i,
        run() {
          paint = i
          paints.forEach((mat) => mat.color.set(color))
        },
      })),
      {
        label: '车门',
        active: () => open,
        run() {
          open = !open
        },
      },
      {
        label: '车灯',
        active: () => lit,
        run() {
          lit = !lit
          headlights()
        },
      },
      {
        label: '转台',
        active: () => turning,
        run() {
          turning = !turning
        },
      },
    ],
    update(_, dt) {
      if (turning) stand.rotation.y -= dt * 0.14
      const target = open ? 1.14 : 0
      angle = dt ? T.MathUtils.damp(angle, target, 5, dt) : target
      doors.forEach((door, i) => door?.rotation.set(angle, (i ? 1 : -1) * angle * 0.2, 0))
    },
    dispose() {
      env.dispose()
    },
  }
}
