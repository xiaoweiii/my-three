import * as T from 'three'
import { instances, mesh, sky } from './shapes'

import { studio, finish } from './finish'
import { skyline } from './city'
import { valley, lake } from './valley'
import { alpineLake } from './reflections'
import { carriage } from './carriage'

const period = 480
const frequency = (2 * Math.PI) / period
const trackX = (z) => 21 * Math.cos(z * frequency)
const slope = (z) => -21 * frequency * Math.sin(z * frequency)
const heading = (z) => Math.atan(slope(z))

// 以切线为方向分段铺设轨道。每组桥墩和枕木都共享一个实例化网格。
const trainScale = 1.14
function viaduct(parent, neon, assets) {
  const concrete = assets?.bridge
  const ballast = []
  const structure = []
  const wire = concrete ? 5.46 : 5.98
  const gauge = concrete ? 0.75 * trainScale : 1.06
  const parts = []
  function piece(z, x, y, width, height, length, color, batch = parts) {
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
  if (concrete) {
    const bed = instances(parent, new T.BoxGeometry(), ballast)
    bed.material.map = assets.gravel
    bed.receiveShadow = true
    const pillars = instances(parent, new T.BoxGeometry(), structure)
    pillars.material.dispose()
    pillars.material = concrete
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
    const strips = instances(parent, new T.BoxGeometry(), parts)
    strips.material.dispose()
    strips.material = new T.MeshBasicMaterial()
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

// GLB 采用 +Z 为前方，轨道沿 -Z 行进。先把原点放在每节车厢的轮轨接触面。
function importedCars(model) {
  const power = model.getObjectByName('power_car')
  const coach = model.getObjectByName('coach')
  const cars = [power, coach, coach.clone(), coach.clone(), coach.clone(), power.clone()]
  const wheels = []
  const lamp = new T.MeshStandardMaterial({ emissive: 0xfff5dc, emissiveIntensity: 6 })
  const tail = new T.MeshStandardMaterial({ emissive: 0xff1329, emissiveIntensity: 1.6 })
  const groups = cars.map((body, index) => {
    const car = new T.Group()
    body.rotation.y = Math.PI
    body.scale.setScalar(trainScale)
    body.position.set(0, -0.64 * trainScale, 0)
    body.traverse((part) => {
      if (part.name.startsWith('wheelset_') && !part.isMesh) wheels.push(part)
      if (part.material?.name === 'lamp') part.material = index === 0 ? lamp : tail
    })
    car.add(body)
    const shadow = new T.MeshBasicMaterial({
      color: 0x151121,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
    mesh(
      car,
      new T.PlaneGeometry(3.2, index === 0 || index === 5 ? 21.6 : 21.76),
      shadow,
      0.04,
      0.016,
      0,
    ).rotation.x = -Math.PI / 2
    return car
  })
  return { groups, wheels }
}

export function createScene(scene, style, assets) {
  const neon = style.id === 'neon'
  if (!assets) {
    sky(scene, false, neon)
    studio(scene, neon, false)
  } else scene.add(new T.HemisphereLight(0xc5dfff, 0x909cae, 0.84))
  scene.fog = new T.Fog(neon ? 0x411952 : assets ? 0xb4cce0 : 0xc7e7fa, 30, neon ? 230 : assets ? 395 : 325)

  const world = new T.Group()
  const route = new T.Group()
  scene.add(world)
  world.add(route)
  const section = new T.Group()
  viaduct(section, neon, assets)
  const wave = assets ? alpineLake(scene) : null
  if (!assets) lake(section, period, neon)
  if (neon) skyline(section, false)
  else valley(section, period, assets)
  for (const offset of [-period, 0, period]) {
    const tile = offset === period ? section : section.clone()
    tile.position.z = offset
    route.add(tile)
  }
  const up = new T.Vector3(0, 1, 0)
  let cars, wheels
  if (assets) {
    const imported = importedCars(assets.model)
    cars = imported.groups
    wheels = imported.wheels
  } else {
    const materials = finish(style, true)
    const coach = carriage(false, materials, neon)
    cars = [
      carriage(true, materials, neon),
      coach,
      coach.clone(),
      coach.clone(),
      coach.clone(),
      carriage(true, materials, neon, true),
    ]
  }
  world.add(...cars)

  // 镜头跟随车头。让轨道相对镜头向后移动，并按每节车厢所在位置单独求切线。
  function update(time) {
    const z = -(((time * 26 + period / 2) % period) - period / 2)
    wave?.(time)
    route.position.z = -z
    world.rotation.y = -heading(z)
    world.position.set(-trackX(z), 0, 0).applyAxisAngle(up, -heading(z))
    if (wheels) {
      for (const wheel of wheels) wheel.rotation.x = (26 * time) / (0.456 * trainScale)
    }
    let center = z
    cars.forEach((car, i) => {
      car.position.set(trackX(center), 0, center - z)
      car.rotation.y = heading(center) + (i === cars.length - 1 ? Math.PI : 0)
      const spacing = assets ? (i === 0 || i === 4 ? 19.75 : 19.1) * trainScale : 23
      center += spacing * Math.cos(heading(center + spacing / 2))
    })
  }
  return { eye: [-11, 5.6, -23], target: [0, 2, 0], maxPolarAngle: Math.PI * 0.52, update }
}
