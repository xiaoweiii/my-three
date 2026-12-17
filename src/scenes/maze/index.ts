import * as T from 'three'
import type { SceneFactory } from '../types'
import { releaseScene } from '../player'
import { light, keyboard, pointer, read, round, save } from '../shared/play'
import { mesh } from '../shared/shapes'
import { stars } from '../shared/cosmos'
import { studio } from '../shared/finish'

const layouts = [
  [
    '....*....',
    '.###.###.',
    '...#...#.',
    '.#.##..#.',
    '.#..R..#.',
    '.##..###.',
    '.*...O.*.',
    '..###....',
    '....+....',
  ],
  [
    '.....#...',
    '.###.#.#.',
    '.*.#.O.#.',
    '.#.#.###.',
    '.#.M...*.',
    '.#..O.#..',
    '.####.##.',
    '...*..R..',
    '.+...O...',
  ],
  [
    '...#..*..',
    '.O.#.###.',
    '.#.R...#.',
    '.#.##O.#.',
    '.*...#...',
    '##M#.#.#.',
    '...#...#.',
    '.O.###.#.',
    '....+..*.',
  ],
].map((rows) => rows.join('').split(''))
export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  light(scene, 0x11112b)
  studio(scene, true, false)
  scene.background = new T.Color(0x0a0d24)
  stars(scene)
  const board = new T.Group(),
    level = new T.Group()
  scene.add(board)
  board.add(level)
  const ball = mesh(
    board,
    new T.SphereGeometry(0.295, 36, 24),
    new T.MeshPhysicalMaterial({
      color: 0x94fcff,
      metalness: 0.54,
      roughness: 0.08,
      clearcoat: 1,
      emissive: 0x0c6d86,
    }),
  )
  ball.castShadow = true
  const keys = keyboard(),
    drag = new T.Vector2(),
    tilt = new T.Vector2(),
    sensor = new T.Vector2(),
    v = new T.Vector2()
  let stage = 0,
    elapsed = 0,
    won = false,
    editing = false,
    custom = false,
    gyro = false,
    notice = '',
    falls = 0,
    active = false,
    flight = 0,
    fall = 0
  let cells = [...layouts[0]]
  const blocks: T.Object3D[] = [],
    crystals: T.Object3D[] = [],
    tiles: T.Object3D[] = [],
    hazards: T.Object3D[] = []
  function respawn() {
    ball.position.set(-4, 0.42, 4)
    v.setScalar(0)
    flight = fall = 0
  }
  function build() {
    releaseScene(level)
    level.clear()
    blocks.length = crystals.length = tiles.length = hazards.length = 0
    elapsed = falls = 0
    active = won = false
    notice = ''
    respawn()
    for (const s of [-1, 1]) {
      round(level, 0x7755d8, [0.18, 0.55, 9.4], [4.59 * s, 0.03, 0])
      round(level, 0x7755d8, [9.2, 0.55, 0.18], [0, 0.03, 4.59 * s])
    }
    cells.forEach((c, i) => {
      const x = (i % 9) - 4,
        z = Math.floor(i / 9) - 4
      const tile = round(level, i % 2 ? 0x24355e : 0x2b3f70, [0.99, 0.33, 0.99], [x, -0.165, z], 0.035)
      tile.receiveShadow = true
      tile.visible = c !== 'O'
      tiles.push(tile)
      if (c === '#') {
        const wall = round(level, 0x9a99ff, [0.99, 0.57, 0.99], [x, 0.28, z], 0.075)
        wall.castShadow = true
        blocks.push(wall)
      }
      if (c === '*') {
        const gem = mesh(
          level,
          new T.OctahedronGeometry(0.33),
          new T.MeshStandardMaterial({ color: 0xffaf1a, emissive: 0xed6600, flatShading: true }),
          x,
          0.5,
          z,
        )
        gem.scale.y = 1.62
        crystals.push(gem)
      }
      if (c === 'R' || c === 'M') {
        const trap = round(level, 0xff356f, c === 'R' ? [1.65, 0.29, 0.24] : [0.71, 0.42, 0.71], [x, 0.25, z])
        trap.userData = { x, c }
        hazards.push(trap)
      }
      if (i === 8 || i === 72 || c === '+') {
        const ring = mesh(
          level,
          new T.TorusGeometry(0.39, 0.065, 10, 36),
          new T.MeshBasicMaterial({ color: i === 8 ? 0x4aff99 : i === 72 ? 0x32cbff : 0xff708d }),
          x,
          0.055,
          z,
        )
        ring.rotation.x = Math.PI / 2
      }
    })
  }
  build()
  const off = pointer(renderer, camera, {
    start: () => true,
    move(_, __, d) {
      drag.set(d.x, d.y).multiplyScalar(0.022).clampLength(0, 1)
    },
    end() {
      drag.setScalar(0)
    },
    tap(ray) {
      if (!editing) return
      const hit = ray.intersectObjects(tiles, false)[0]
      if (!hit) return
      const i = tiles.indexOf(hit.object)
      if (i === 72 || i === 8) return
      const seq = '.#*O+RM'
      cells[i] = seq[(seq.indexOf(cells[i]) + 1) % seq.length]
      custom = true
      build()
    },
  })
  let zero: number | undefined
  function motion(e: DeviceOrientationEvent) {
    if (!gyro || e.beta == null || e.gamma == null) return
    if (zero === undefined) {
      zero = e.beta
      notice = ''
    }
    sensor.set(e.gamma / 18, (e.beta - zero) / 18).clampLength(0, 1)
  }
  window.addEventListener('deviceorientation', motion)
  const pos = ball.position
  const key = () => 'maze' + stage
  function tick(dt: number) {
    const x = pos.x,
      z = pos.z
    if (fall > 0) {
      fall += dt
      pos.y -= 12 * dt
      if (fall > 0.36) {
        falls++
        respawn()
      }
      return
    }
    v.addScaledVector(tilt, dt * 13)
      .multiplyScalar(Math.exp(-1.9 * dt))
      .clampLength(0, 5)
    pos.x = T.MathUtils.clamp(x + v.x * dt, -4.2, 4.2)
    pos.z = T.MathUtils.clamp(z + v.y * dt, -4.2, 4.2)
    flight = Math.max(0, flight - dt)
    pos.y = 0.31 + Math.sin((flight * Math.PI) / 0.63) * 1.26
    if (pos.y < 0.84)
      for (const b of blocks) {
        // 圆与轴对齐方块的最近点，沿碰撞法线推开，保留切向速度。
        const d = new T.Vector2(pos.x - b.position.x, pos.z - b.position.z)
        d.sub(d.clone().clampScalar(-0.5, 0.5))
        const l = d.length()
        if (l >= 0.297 || l === 0) continue
        d.normalize()
        pos.x += d.x * (0.297 - l)
        pos.z += d.y * (0.297 - l)
        v.addScaledVector(d, -1.25 * Math.min(0, v.dot(d)))
      }
    ball.rotation.z -= (pos.x - x) / 0.3
    ball.rotation.x += (pos.z - z) / 0.3
    for (const gem of crystals) if (gem.position.distanceTo(pos) < 0.63) gem.visible = false
    const cell = cells[Math.round(pos.x) + 4 + (Math.round(pos.z) + 4) * 9]
    if (cell === 'O' && !flight) fall = 0.01
    if (cell === '+' && !flight && v.length() > 0.3) flight = 0.63
    for (const h of hazards) {
      const local = h.worldToLocal(board.localToWorld(pos.clone()))
      if (
        Math.abs(local.y) < 0.42 &&
        Math.abs(local.x) < (h.userData.c === 'R' ? 1 : 0.53) &&
        Math.abs(local.z) < (h.userData.c === 'R' ? 0.34 : 0.53)
      )
        fall = 0.01
    }
    if (pos.x > 3.5 && pos.z < -3.5 && crystals.every((g) => !g.visible)) {
      won = true
      if (!custom && elapsed < (read<number>(key()) ?? Infinity)) save(key(), elapsed)
    }
  }
  return {
    eye: [0, 14, 9.6],
    target: [0, 0, 0.55],
    distance: [11, 22],
    orbit: () => false,
    aces: true,
    shadows: true,
    actions: [
      ...layouts.map((layout, i) => ({
        label: '第 ' + (i + 1) + ' 关',
        active: () => i === stage && !custom,
        run() {
          stage = i
          custom = editing = false
          cells = [...layout]
          build()
        },
      })),
      { label: '重来', resume: true, run: build },
      {
        label: '体感',
        active: () => gyro,
        run: async () => {
          if (gyro) {
            gyro = false
            return
          }
          if (!window.DeviceOrientationEvent) {
            notice = '设备不支持体感'
            return
          }
          const api = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
            requestPermission?: () => Promise<string>
          }
          try {
            if (api.requestPermission && (await api.requestPermission()) !== 'granted') {
              notice = '未授权体感'
              return
            }
          } catch {
            notice = '无法开启体感'
            return
          }
          gyro = true
          zero = undefined
          sensor.setScalar(0)
          notice = '请保持手机平稳以校准'
        },
      },
      {
        label: '编辑',
        active: () => editing,
        run() {
          editing = !editing
          build()
        },
      },
      {
        label: '存关卡',
        run() {
          save('mazeCustom', cells)
          notice = '关卡已保存'
        },
      },
      {
        label: '读关卡',
        run() {
          const data = read<string[]>('mazeCustom')
          if (!data) {
            notice = '暂无自定义关卡'
            return
          }
          cells = data
          custom = true
          editing = false
          build()
        },
      },
    ],
    status: () => {
      if (notice) return notice
      if (editing) return '点击格子切换墙、水晶、坑洞或机关 · 再点编辑试玩'
      const best = custom ? null : read<number>(key())
      return (
        (won
          ? '通关 ' + (elapsed < 25 && !falls ? '★★★' : elapsed < 50 ? '★★' : '★')
          : '水晶 ' + crystals.filter((g) => !g.visible).length + '/' + crystals.length) +
        ' · ' +
        elapsed.toFixed(1) +
        ' s · 失误 ' +
        falls +
        (best ? ' · 最快 ' + best.toFixed(1) + ' s' : '')
      )
    },
    update(t, dt) {
      if (editing || won) {
        board.rotation.set(0, 0, 0)
        return
      }
      crystals.forEach((g) => {
        g.rotation.y = t * 2
        g.position.y = 0.46 + Math.sin(t * 3) * 0.08
      })
      for (const h of hazards)
        if (h.userData.c === 'R') h.rotation.y = t * 2
        else h.position.x = h.userData.x + Math.sin(t * 2) * 0.56
      tilt.set(keys.x(), -keys.y()).add(drag)
      if (gyro) tilt.add(sensor)
      tilt.clampLength(0, 1)
      board.rotation.set(tilt.y * 0.115, 0, -tilt.x * 0.115)
      if (tilt.length() > 0.04) {
        active = true
        notice = ''
      }
      if (!active) return
      elapsed += dt
      const steps = Math.ceil(dt * 120)
      for (let i = 0; i < steps && !won; i++) tick(dt / steps)
    },
    dispose() {
      window.removeEventListener('deviceorientation', motion)
      keys.dispose()
      off()
    },
  }
}
