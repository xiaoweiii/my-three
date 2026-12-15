import * as T from 'three'
import type { SceneFactory } from '../types'
import { mesh } from '../shared/shapes'
import { sky } from '../shared/sky'
import { studio, finish } from '../shared/finish'
import { skyline } from '../shared/city'
import { valley, lake } from './valley'
import { alpineLake } from './reflections'
import { carriage } from './carriage'
import { heading, period, trackX, trainScale, viaduct } from './track'

// GLB 采用 +Z 为前方，轨道沿 -Z 行进。先把原点放在每节车厢的轮轨接触面。
function importedCars(model: T.Group) {
  const power = model.getObjectByName('power_car')
  const coach = model.getObjectByName('coach')
  if (!power || !coach) throw new Error('动车模型缺少 power_car 或 coach 节点')
  const cars = [power, coach, coach.clone(), coach.clone(), coach.clone(), power.clone()]
  const wheels: T.Object3D[] = []
  const lamp = new T.MeshStandardMaterial({ emissive: 0xfff5dc, emissiveIntensity: 6 })
  const tail = new T.MeshStandardMaterial({ emissive: 0xff1329, emissiveIntensity: 1.6 })
  const groups = cars.map((body, index) => {
    const car = new T.Group()
    body.rotation.y = Math.PI
    body.scale.setScalar(trainScale)
    body.position.set(0, -0.64 * trainScale, 0)
    body.traverse((part) => {
      if (part instanceof T.Mesh) {
        if (part.material.name === 'lamp') part.material = index === 0 ? lamp : tail
      } else if (part.name.startsWith('wheelset_')) wheels.push(part)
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

export const createScene: SceneFactory = async (scene, style, renderer) => {
  const assets =
    style.id === 'real'
      ? await import('../shared/assets').then(({ loadTrainAssets }) => loadTrainAssets(scene, renderer))
      : undefined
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
  let cars: T.Group[]
  let wheels: T.Object3D[] = []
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
  function update(time: number) {
    const z = -(((time * 26 + period / 2) % period) - period / 2)
    wave?.(time)
    route.position.z = -z
    world.rotation.y = -heading(z)
    world.position.set(-trackX(z), 0, 0).applyAxisAngle(up, -heading(z))
    for (const wheel of wheels) wheel.rotation.x = (26 * time) / (0.456 * trainScale)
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
