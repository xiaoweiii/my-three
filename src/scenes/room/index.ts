import * as T from 'three'
import type { SceneFactory } from '../types'
import { releaseScene } from '../player'
import { keyboard, ground, light, pointer, read, round, save, snapshot } from '../shared/play'
import { box, mesh, ellipsoid } from '../shared/shapes'
const kinds = ['沙发', '茶几', '床', '绿植', '书柜', '落地灯']
const sizes = [
  [3.25, 1.38],
  [2, 1],
  [2.55, 3.45],
  [0.85, 0.85],
  [2, 0.68],
  [0.85, 0.85],
]
const fabrics = [0x327f82, 0xc77949, 0xecc461, 0x8777b0, 0xcbd9ea]
type Item = { kind: number; x: number; z: number; r: number; color: number }
type Plan = { items: Item[]; theme: number; floor: number; size: number }
const wood = 0x9b5932
function furniture(item: Item) {
  const g = new T.Group(),
    color = fabrics[item.color]
  const block = (c: number, w: number, h: number, d: number, x: number, y: number, z: number) =>
    round(g, c, [w, h, d], [x, y, z], 0.075)
  switch (item.kind) {
    case 0:
      block(color, 3.23, 0.44, 1.37, 0, 0.34, 0)
      block(color, 3.2, 0.98, 0.36, 0, 0.71, -0.5)
      for (const s of [-1, 1]) {
        block(color, 0.29, 0.73, 1.3, s * 1.47, 0.53, 0)
        block(color, 1.3, 0.26, 1, s * 0.658, 0.6, 0.17)
        block(s > 0 ? 0xeab447 : 0xf6dfb4, 0.66, 0.62, 0.22, s * 0.92, 1, -0.14).rotation.z = 0.2 * s
      }
      break
    case 1:
      block(wood, 2, 0.14, 1, 0, 0.53, 0)
      for (const x of [-0.82, 0.82])
        for (const z of [-0.33, 0.33]) block(0x3a2836, 0.1, 0.52, 0.1, x, 0.26, z)
      block(color, 0.54, 0.095, 0.42, -0.32, 0.65, 0.05).rotation.y = 0.3
      mesh(g, new T.CylinderGeometry(0.115, 0.09, 0.23), 0xfff8ed, 0.55, 0.72, -0.1)
      break
    case 2:
      block(wood, 2.55, 0.42, 3.4, 0, 0.24, 0)
      block(wood, 2.55, 1.36, 0.14, 0, 0.72, -1.64)
      block(0xfff9ee, 2.42, 0.32, 3.16, 0, 0.58, 0)
      block(color, 2.48, 0.28, 2.26, 0, 0.77, 0.5)
      block(0xf8c362, 2.49, 0.06, 0.53, 0, 0.93, 1)
      for (const x of [-0.59, 0.59]) block(0xffebcf, 1, 0.23, 0.65, x, 0.86, -1.04)
      break
    case 3:
      mesh(g, new T.CylinderGeometry(0.4, 0.29, 0.69, 16), color, 0, 0.35, 0)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4
        const leaf = ellipsoid(
          g,
          j % 2 ? 0x257553 : 0x5ca442,
          [0.19, 0.59, 0.14],
          Math.sin(a) * 0.25,
          1 + (j % 3) * 0.24,
          Math.cos(a) * 0.25,
        )
        leaf.rotation.set(0.51 * Math.cos(a), 0, -0.51 * Math.sin(a))
      }
      break
    case 4:
      for (const x of [-0.95, 0.95]) block(wood, 0.1, 2.48, 0.68, x, 1.24, 0)
      for (let i = 0; i <= 4; i++) {
        block(wood, 2, 0.09, 0.68, 0, 0.07 + i * 0.59, 0)
        if (i < 4)
          for (let j = 0; j < 8; j++) {
            const h = 0.28 + ((i + j * 3) % 5) * 0.05
            box(
              g,
              fabrics[(i + j + item.color) % 5],
              [0.164, h, 0.42],
              j * 0.195 - 0.76,
              0.12 + h / 2 + i * 0.59,
              0,
            )
          }
      }
      break
    case 5:
      mesh(g, new T.CylinderGeometry(0.36, 0.38, 0.1), wood, 0, 0.05, 0)
      mesh(g, new T.CylinderGeometry(0.033, 0.033, 2), wood, 0, 1, 0)
      mesh(
        g,
        new T.CylinderGeometry(0.27, 0.43, 0.54, 24),
        new T.MeshPhongMaterial({ color, emissive: 0x9d5721 }),
        0,
        2,
        0,
      )
      break
  }
  g.traverse((o) => (o.castShadow = o.receiveShadow = true))
  return g
}

export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  light(scene, 0xe4cdb8)
  const sun = scene.children.find((c) => c instanceof T.DirectionalLight) as T.DirectionalLight
  const room = new T.Group()
  scene.add(room)
  let plan: Plan = read('room') ?? {
    theme: 0,
    size: 10,
    floor: 0,
    items: [
      [0, -1, -2.6, 0, 0],
      [1, -1, -0.65, 0, 1],
      [2, 3, -2.12, 0, 3],
      [3, -3.67, -2.7, 0, 1],
      [4, -4.42, 1.4, 1, 2],
      [5, 1.05, -3, 0, 2],
      [3, 3.6, 2, 0, 2],
    ].map(([kind, x, z, r, color]) => ({ kind, x, z, r, color })),
  }
  let groups: T.Group[] = [],
    selected = -1,
    notice = '',
    walk = false,
    yaw = 0
  const keys = keyboard(),
    offset = new T.Vector3(),
    eye = new T.Vector3(0, 1.62, 3)
  const outline = new T.BoxHelper(new T.Group(), 0xf7a22c)
  outline.visible = false
  scene.add(outline)
  const size = () => plan.size / 2
  function bounds(i: Item) {
    return i.r % 2 ? [sizes[i.kind][1], sizes[i.kind][0]] : sizes[i.kind]
  }
  function valid(o: Item) {
    const [w, d] = bounds(o)
    return (
      Math.abs(o.x) + w / 2 <= size() &&
      Math.abs(o.z) + d / 2 <= size() - 1 &&
      plan.items.every((it) => {
        const [a, b] = bounds(it)
        return (
          o === it || Math.abs(o.x - it.x) >= (a + w) / 2 - 0.01 || Math.abs(o.z - it.z) >= (b + d) / 2 - 0.01
        )
      })
    )
  }
  function sync(i: number) {
    const o = plan.items[i],
      g = groups[i]
    g.position.set(o.x, 0, o.z)
    g.rotation.y = (o.r * Math.PI) / 2
  }
  function build() {
    releaseScene(room)
    room.clear()
    const w = plan.size,
      d = w - 2,
      c = [0xf5dfbb, 0x84b6ba, 0x404868][plan.theme]
    const floor = [0xc99060, 0xebe4d7, 0x534448][plan.floor]
    box(room, 0x775646, [w + 0.28, 0.28, d + 0.28], 0, -0.18, 0)
    for (let j = 0; j < d * 2; j++) box(room, floor, [w, 0.08, 0.488], 0, -0.04, 0.25 + j * 0.5 - d / 2)
    box(room, c, [w, 0.18 + 3.6, 0.18], 0, 1.8, -d / 2 - 0.09)
    box(room, c, [0.18, 3.78, d + 0.18], -w / 2 - 0.09, 1.8, -0.09)
    for (let i = -1; i <= 1; i++) {
      box(room, wood, [1.14, 1.42, 0.08], -1 + i * 1.35, 2.31, -d / 2 + 0.05)
      box(room, 0xfff2df, [1, 1.28, 0.08], -1 + i * 1.35, 2.31, -d / 2 + 0.1)
      mesh(room, new T.CircleGeometry(0.39, 48), fabrics[i + 1], -1 + i * 1.35, 2.38, -d / 2 + 0.16)
    }
    box(room, 0xfff5ec, [0.14, 2.42, 2.9], -w / 2 + 0.08, 2, -1.52)
    for (const z of [-2.16, -0.87]) box(room, 0x82caff, [0.14, 2.16, 1.18], -w / 2 + 0.09, 2, z)
    round(room, 0xf7dfb2, [4, 0.025, 3.07], [-1, 0.018, -0.77])
    room.traverse((o) => (o.receiveShadow = true))
    groups = plan.items.map((o) => furniture(o))
    groups.forEach((g, i) => {
      room.add(g)
      sync(i)
    })
  }
  build()
  function insert(kind: number) {
    walk = false
    const o = { kind, x: 0, z: 0, r: 0, color: kind % 5 }
    for (let r = 0; r < size() * 1.5; r += 0.3)
      for (let j = 0; j < 36; j++) {
        o.x = Math.round(r * Math.cos((j * 1.57) / 9) * 4) / 4
        o.z = Math.round(r * Math.sin((j * 1.57) / 9) * 4) / 4
        if (valid(o)) {
          selected = plan.items.push(o) - 1
          build()
          notice = ''
          return
        }
      }
    notice = '空间不足，请扩大房间'
  }
  const off = pointer(renderer, camera, {
    start(ray) {
      if (walk) return true
      const hit = ray.intersectObjects(groups)[0]
      selected = -1
      notice = ''
      if (!hit) return false
      selected = groups.findIndex((g) => g.children.includes(hit.object))
      const p = ground(ray)
      if (selected < 0 || !p) return false
      offset.copy(groups[selected].position).sub(p)
      return true
    },
    move(ray, e) {
      if (walk) {
        yaw -= e.movementX * 0.009
        return
      }
      const o = plan.items[selected],
        p = ground(ray)
      if (!p || !o) return
      const { x, z } = o
      p.add(offset)
      o.x = Math.round(p.x * 4) / 4
      o.z = Math.round(p.z * 4) / 4
      if (!valid(o)) {
        o.x = x
        o.z = z
      }
      sync(selected)
    },
  })
  function select(fn: (o: Item) => void) {
    const o = plan.items[selected]
    if (!o) {
      notice = '请先选择家具'
      return
    }
    notice = ''
    fn(o)
    build()
  }
  return {
    eye: [9, 10, 13],
    target: [0, 1, 0],
    distance: [6, 30],
    maxPolarAngle: 1.52,
    aces: false,
    shadows: true,
    actions: [
      ...kinds.map((label, i) => ({
        label,
        run() {
          insert(i)
        },
      })),
      {
        label: '旋转',
        run() {
          select((o) => {
            o.r++
            if (!valid(o)) {
              o.r--
              notice = '旋转空间不足'
            }
          })
        },
      },
      {
        label: '换色',
        run() {
          select((o) => (o.color = (o.color + 1) % 5))
        },
      },
      {
        label: '删除',
        run() {
          select(() => {
            plan.items.splice(selected, 1)
            selected = -1
          })
        },
      },
      {
        label: '尺寸',
        run() {
          const old = plan.size
          plan.size = old === 14 ? 8 : old + 2
          if (!plan.items.every(valid)) {
            plan.size = old
            notice = '家具超出边界，请先移入内侧'
          } else {
            notice = ''
            build()
          }
        },
      },
      {
        label: '墙面',
        run() {
          plan.theme = (plan.theme + 1) % 3
          build()
        },
      },
      {
        label: '地板',
        run() {
          plan.floor = (plan.floor + 1) % 3
          build()
        },
      },
      {
        label: '灯光',
        run() {
          sun.intensity = sun.intensity > 1 ? 0.35 : 3
          sun.color.set(sun.intensity > 1 ? 0xfff3db : 0xff9044)
        },
      },
      {
        label: '漫游',
        active: () => walk,
        run() {
          walk = !walk
          keys.keys.clear()
          selected = -1
          notice = ''
          if (!walk) camera.position.set(9, 10, 13)
        },
      },
      {
        label: '保存',
        run() {
          save('room', plan)
          notice = '已保存，下次进入自动读取'
        },
      },
      {
        label: '导出',
        run() {
          outline.visible = false
          snapshot(renderer, scene, camera, 'room')
        },
      },
    ],
    orbit: () => !walk,
    get pad() {
      return walk ? keys.keys : undefined
    },
    status: () =>
      walk
        ? '拖动转向 · WASD 行走 · 再点漫游退出'
        : notice ||
          plan.size +
            ' × ' +
            (plan.size - 2) +
            ' m · ' +
            (selected < 0 ? '选择家具' : kinds[plan.items[selected].kind]),
    update(_, dt) {
      outline.visible = !!groups[selected] && !walk
      if (outline.visible) outline.setFromObject(groups[selected])
      if (walk) {
        yaw -= keys.x() * dt * 1.9
        const forward = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
        eye.addScaledVector(forward, keys.y() * dt * 3)
        eye.x = T.MathUtils.clamp(eye.x, -size() + 0.2, size() - 0.2)
        eye.z = T.MathUtils.clamp(eye.z, -size() + 1.2, size() - 1.2)
        camera.position.copy(eye)
        camera.lookAt(eye.clone().add(forward))
      }
    },
    dispose() {
      off()
      keys.dispose()
    },
  }
}
