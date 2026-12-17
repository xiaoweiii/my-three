import * as T from 'three'
import { loadModel } from '../shared/assets'
import { studio, texture, randomSource } from '../shared/finish'
import { box, mesh, instances, type Instance } from '../shared/shapes'
import { keyboard, read, save } from '../shared/play'
import type { SceneFactory } from '../types'

const spacing = 52,
  limit = spacing * 2 + 6
const coins = [
  [0, 14],
  [0, -12],
  [0, -52],
  [52, -52],
  [52, 0],
  [52, 52],
  [0, 52],
  [-52, 52],
  [-52, 0],
  [-52, -52],
  [-52, -104],
  [0, -104],
]
// 中心路口的东西向道路从南北车道上方跨过，两侧各有 32 米坡道。
function elevation(x: number) {
  return 6 * T.MathUtils.clamp((40 - Math.abs(x)) / 32, 0, 1)
}
function city(scene: T.Scene) {
  const rand = randomSource(502)
  const towers: Instance[] = [],
    trim: Instance[] = []
  const detail = (position: T.Vector3Tuple, size: T.Vector3Tuple, color: number) =>
    trim.push({ position, size, color })
  const windows = texture(512, 1024, (c) => {
    c.fillStyle = '#13122f'
    c.fillRect(0, 0, 512, 1024)
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 32; j++) {
        c.fillStyle = rand() < 0.76 ? '#272458' : rand() < 0.65 ? '#3ba8fa' : '#f749aa'
        c.fillRect(i * 36 + 3, j * 32 + 2, 27, 14)
      }
  })
  for (let i = -3; i < 3; i++)
    for (let j = -3; j < 3; j++) {
      const bx = (i + 0.5) * spacing,
        bz = (j + 0.5) * spacing
      const neon = (i + j) % 2 ? 0xff328d : 0x13deff
      detail([bx, 0.15, bz], [36, 0.3, 36], 0x353259)
      for (const a of [-1, 1]) {
        detail([bx + a * 17.96, 0.34, bz], [0.12, 0.12, 36], neon)
        detail([bx, 0.34, bz + a * 17.96], [36, 0.12, 0.12], neon)
        for (const b of [-1, 1]) {
          const x = bx + a * 8.65,
            z = bz + b * 8.65,
            h = 12 + rand() ** 2 * 65
          towers.push({ position: [x, h / 2, z], size: [16, h, 16], color: 0xffffff })
          detail([x + a * 8, h / 2, z + b * 8], [0.24, h, 0.24], neon)
          detail([x, 4.3, z], [16.22, 0.14, 16.22], neon)
          detail([x, h - 0.1, z], [16.22, 0.38, 16.22], neon)
          detail([x, 2, z], [16.1, 3.85, 16.1], 0x171430)
          for (let k = 0; k < 5; k++) {
            detail([x + a * 8.1, 2, z - 6 + k * 3], [0.12, 2.85, 1.65], k % 3 ? 0x293461 : neon)
            detail([x - 6 + k * 3, 2, z + b * 8.1], [1.65, 2.85, 0.12], k % 2 ? 0x293461 : neon)
          }
        }
      }
    }
  for (let i = -2; i <= 2; i++) {
    for (let j = -109; j <= 109; j += 6) {
      detail([i * spacing, 0.015, j], [0.11, 0.025, 3], 0xffdc87)
      detail([j, 0.015, i * spacing], [3, 0.025, 0.11], 0xffdc87)
    }
    for (const s of [-1, 1]) {
      detail([s * 112, 1, i * spacing], [0.2, 2, 16], 0xff2169)
      detail([i * spacing, 1, s * 112], [16, 2, 0.2], 0xff2169)
    }
  }
  const roofs: T.Object3D[] = []
  const flyover = new T.Group()
  scene.add(flyover)
  const asphaltTop = new T.MeshBasicMaterial({ color: 0x292548 })
  const edge = new T.MeshBasicMaterial({ color: 0x4bceff })
  for (const x of [-24, 0, 24]) {
    const segment = new T.Group()
    segment.position.set(x, elevation(x), 0)
    segment.rotation.z = x === 0 ? 0 : -Math.sign(x) * Math.atan(6 / 32)
    const length = x === 0 ? 16 : Math.hypot(32, 6)
    box(segment, asphaltTop, [length, 0.4, 16], 0, -0.2, 0)
    for (const s of [-1, 1]) box(segment, edge, [length, 0.18, 0.14], 0, 0.1, 7.88 * s)
    for (let j = 2; j < length; j += 6) box(segment, edge, [2, 0.02, 0.1], j - length / 2, 0.016, 0)
    flyover.add(segment)
  }
  for (const z of [-78, 78]) {
    const tunnel = new T.Group()
    scene.add(tunnel)
    roofs.push(tunnel)
    box(tunnel, new T.MeshBasicMaterial({ color: 0x232340 }), [18, 2.4, 31], 0, 7, z)
    for (let i = -14; i <= 14; i += 3) box(tunnel, edge, [15, 0.12, 0.17], 0, 5.77, z + i)
    box(tunnel, asphaltTop, [17, 1.3, 3], 0, 5.8, -z / 3)
    box(tunnel, new T.MeshBasicMaterial({ color: 0xff2899 }), [17, 0.18, 3.1], 0, 5.18, -z / 3)
  }
  for (let k = -110; k <= 110; k += 4) {
    for (const s of [-1, 1]) {
      detail([7.34 * s, 0.02, k], [0.08, 0.02, 3.85], 0x67afd9)
      detail([k, 0.02, 7.34 * s], [3.85, 0.02, 0.08], 0x67afd9)
    }
  }
  instances(scene, new T.BoxGeometry(), towers, new T.MeshBasicMaterial({ map: windows }))
  instances(scene, new T.BoxGeometry(), trim, new T.MeshBasicMaterial())
  const asphalt = texture(512, 512, (c) => {
    c.fillStyle = '#272340'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 40000; i++) {
      c.fillStyle = rand() < 0.5 ? '#090f2855' : '#8fa5dc30'
      c.fillRect(rand() * 512, rand() * 512, 2, 1)
    }
  })
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.repeat.set(21, 21)
  mesh(
    scene,
    new T.PlaneGeometry(280, 280),
    new T.MeshStandardMaterial({ map: asphalt, roughness: 0.44, metalness: 0.22 }),
  ).rotation.x = -Math.PI / 2
  return { flyover, roofs }
}

export const createScene: SceneFactory = async (scene, _style, renderer) => {
  const car = await loadModel(renderer, 'supercar')
  studio(scene, true, false)
  const fog = new T.FogExp2(0x542f85, 0.013)
  scene.fog = fog
  scene.background = fog.color
  const ambient = new T.HemisphereLight(0xc8cfff, 0xff5eb1, 1.1)
  scene.add(ambient, car)
  car.traverse((o) => {
    if (o instanceof T.Mesh)
      for (const m of [o.material].flat()) {
        if (m.name === 'paint') m.color.set(0x1479ee)
        if (m.name.startsWith('light_rear')) {
          m.emissive.set(0xff1033)
          m.emissiveIntensity = 4
        }
      }
  })
  const tail = new T.PointLight(0xff1658, 11, 5)
  tail.position.set(0, 0.35, -2.3)
  car.add(tail)
  const shade = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 10, 64, 64, 64)
    g.addColorStop(0, '#000000ff')
    g.addColorStop(0.69, '#000000db')
    g.addColorStop(1, '#00000000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const shadow = mesh(
    car,
    new T.PlaneGeometry(3.5, 6.5),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    0,
    0.035,
    0,
  )
  shadow.rotation.x = -Math.PI / 2
  const { flyover, roofs } = city(scene)
  const rings = coins.map(([x, z]) =>
    mesh(
      scene,
      new T.TorusGeometry(1.16, 0.15, 10, 40),
      new T.MeshBasicMaterial({ color: 0xffcb30 }),
      x,
      1.36,
      z,
    ),
  )
  const rainGeo = new T.BufferGeometry(),
    rainPos = []
  for (let i = 0; i < 1700; i++) {
    const x = Math.random() * 40 - 20,
      y = Math.random() * 29,
      z = Math.random() * 40 - 20
    rainPos.push(x, y, z, x + 0.05, y + 0.58, z)
  }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(rainPos, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0x87aaff, transparent: true, opacity: 0.43 }),
  )
  scene.add(rain)
  rain.visible = false
  const mini = document.createElement('canvas')
  mini.width = mini.height = 248
  mini.className = 'minimap'
  mini.style.cssText =
    'position:absolute;right:14px;top:clamp(152px,25vh,230px);width:clamp(78px,13vw,128px);aspect-ratio:1;border-radius:16px;border:1px solid #ffffff42;pointer-events:none'
  renderer.domElement.parentElement?.append(mini)
  const ctx = mini.getContext('2d')!,
    keys = keyboard()
  let angle = 0,
    speed = 0,
    day = false,
    challenge = false,
    remaining = 90,
    collected = 0,
    above = false,
    best = read<number>('drive') ?? 0
  const vel = new T.Vector3(),
    dir = new T.Vector3()
  let onBridge = false
  function restart(race: boolean) {
    onBridge = false
    car.position.set(0, 0.05, 34)
    angle = speed = collected = 0
    vel.setScalar(0)
    challenge = race
    remaining = 90
    rings.forEach((r) => (r.visible = true))
  }
  restart(false)
  function map() {
    ctx.clearRect(0, 0, 248, 248)
    ctx.fillStyle = '#090b22dc'
    ctx.fillRect(0, 0, 248, 248)
    ctx.fillStyle = '#494971'
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(116 + i * spacing, 12, 16, 224)
      ctx.fillRect(12, 116 + i * spacing, 224, 16)
    }
    ctx.fillStyle = '#ffd953'
    for (const r of rings)
      if (r.visible) {
        ctx.beginPath()
        ctx.arc(r.position.x + 124, r.position.z + 124, 5, 0, Math.PI * 2)
        ctx.fill()
      }
    ctx.save()
    ctx.translate(car.position.x + 124, car.position.z + 124)
    ctx.rotate(-angle)
    ctx.fillStyle = '#2cffff'
    ctx.beginPath()
    ctx.moveTo(0, -12)
    ctx.lineTo(8, 8)
    ctx.lineTo(-8, 8)
    ctx.fill()
    ctx.restore()
  }
  function allowed(x: number, z: number) {
    if (onBridge && Math.abs(x) < 40 && Math.abs(z) > 6.5) return false
    if (!onBridge && Math.abs(z) < 7 && Math.abs(x) < 38 && Math.abs(x) > 6.5) return false
    return (
      Math.max(Math.abs(x), Math.abs(z)) < limit &&
      Math.min(
        Math.abs(x - Math.round(x / spacing) * spacing),
        Math.abs(z - Math.round(z / spacing) * spacing),
      ) < 6.5
    )
  }
  return {
    eye: [0, 4, 44],
    target: [0, 1, 34],
    orbit: () => false,
    pad: keys.keys,
    aces: false,
    shadows: false,
    actions: [
      {
        label: '自由驾驶',
        active: () => !challenge,
        run() {
          restart(false)
        },
      },
      {
        label: '限时挑战',
        active: () => challenge,
        resume: true,
        run() {
          restart(true)
        },
      },
      {
        label: '俯视',
        active: () => above,
        run() {
          above = !above
        },
      },
      {
        label: '白昼',
        active: () => day,
        run() {
          day = !day
          fog.color.set(day ? 0x95ceef : 0x542f85)
          ambient.intensity = day ? 3 : 1.1
        },
      },
      {
        label: '雨天',
        active: () => rain.visible,
        run() {
          rain.visible = !rain.visible
        },
      },
      {
        label: '重来',
        run() {
          restart(challenge)
        },
      },
    ],
    status: () =>
      Math.round(Math.abs(speed) * 3.6) +
      ' km/h · ' +
      collected +
      '/' +
      rings.length +
      ' 环 · ' +
      (challenge
        ? (collected === rings.length
            ? '挑战成功'
            : remaining <= 0
              ? '时间到'
              : Math.ceil(remaining) + ' s') +
          ' · 最佳 ' +
          best
        : '自由驾驶'),
    update(t, dt, camera) {
      const drift = keys.keys.has('Space')
      if (challenge && (remaining <= 0 || collected === rings.length)) {
        dt = 0
        speed = 0
      }
      if (challenge) remaining = Math.max(0, remaining - dt)
      speed =
        T.MathUtils.clamp(speed + keys.y() * dt * (keys.y() * speed < 0 ? 28 : 16), -12, 36) *
        Math.exp(-dt * (drift ? 0.83 : keys.y() ? 0.24 : 1.4))
      angle -= keys.x() * dt * (drift ? 2.75 : 1.7) * T.MathUtils.clamp(speed * 0.34, -1, 1)
      dir.set(-Math.sin(angle), 0, -Math.cos(angle))
      vel.lerp(dir.clone().multiplyScalar(speed), 1 - Math.exp(-dt * (drift ? 2.9 : 11)))
      const p = car.position
      for (let i = 0; i < 4; i++) {
        const x = p.x + vel.x * dt * 0.25,
          z = p.z + vel.z * dt * 0.25
        if (allowed(x, z)) {
          if (Math.abs(z) < 6.5 && Math.abs(p.x) >= 40 && Math.abs(x) < 40) onBridge = true
          if (Math.abs(x) >= 40) onBridge = false
          p.x = x
          p.z = z
        } else {
          speed *= -0.18
          vel.setScalar(0)
          break
        }
      }
      p.y = 0.052 + (onBridge ? elevation(p.x) : 0)
      const slope = onBridge ? (elevation(p.x + 1) - elevation(p.x - 1)) * 0.5 : 0
      car.rotation.set(0, angle + Math.PI, Math.atan(slope), 'ZXY')
      flyover.visible = !(above && !onBridge && Math.abs(p.z) < 18)
      roofs.forEach((roof) => (roof.visible = !above))
      rings.forEach((ring, i) => {
        ring.rotation.y = t * 1.6 + i * 0.33
        ring.position.y = 1.5 + 0.22 * Math.sin(t * 2 + i)
        if (ring.visible && ring.position.distanceTo(p) < 3.45) {
          ring.visible = false
          collected++
          if (challenge && collected > best) {
            best = collected
            save('drive', best)
          }
        }
      })
      rain.position.set(p.x, -((t * 13) % 9), p.z)
      let back = 9.8
      // 转弯时拉近跟随相机，避免视线穿过路旁的建筑。
      for (let d = 3; d < 10; d += 0.45) {
        const x = p.x - dir.x * d,
          z = p.z - dir.z * d
        if (
          Math.abs(x - Math.round(x / spacing) * spacing) > 8 &&
          Math.abs(z - Math.round(z / spacing) * spacing) > 8
        ) {
          back = d - 0.4
          break
        }
      }
      camera.position.copy(p).addScaledVector(dir, above ? -4 : -back)
      camera.position.y = p.y + (above ? 19 : 3.2 + (9.8 - back) * 0.24)
      camera.lookAt(
        p
          .clone()
          .addScaledVector(dir, above ? 2 : 2.8)
          .setY(p.y + 0.92),
      )
      map()
    },
    dispose() {
      keys.dispose()
      mini.remove()
    },
  }
}
