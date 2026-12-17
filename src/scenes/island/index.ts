import * as T from 'three'
import type { SceneFactory } from '../types'
import { releaseScene } from '../player'
import { light, pointer, read, save, snapshot } from '../shared/play'
import { mesh, box, instances, type Instance } from '../shared/shapes'
import { randomSource } from '../shared/finish'

type Tile = { h: number; kind: string }
const tools = ['升高', '降低', '松树', '花田', '小屋', '风车', '灯塔', '桥梁', '帆船', '移除']
const seasons = ['春', '夏', '秋', '冬']
export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  light(scene, 0x9ae6ff)
  scene.fog = new T.FogExp2(0x9ae6ff, 0.024)
  const sea = mesh(scene, new T.PlaneGeometry(400, 400), 0x149cc8)
  sea.rotation.x = -Math.PI / 2
  sea.receiveShadow = true
  const ripples: Instance[] = []
  const random = randomSource(26)
  for (let i = 0; i < 460; i++)
    ripples.push({
      position: [random() * 42 - 21, 0.015, random() * 40 - 20],
      size: [0.1 + random() * 0.58, 0.012, 0.026 + random() * 0.052],
      color: 0x9ffbee,
    })
  const foam = instances(scene, new T.BoxGeometry(), ripples)
  let tool = '松树',
    season = 1,
    notice = '',
    seed = 1
  const tiles: Tile[] = [],
    groups: T.Group[] = [],
    undo: { i: number; tile: Tile }[] = []
  const sails = new Map<number, T.Group>(),
    boats = new Map<number, T.Group>()
  for (let q = -7; q <= 7; q++)
    for (let r = -7; r <= 7; r++) {
      if (Math.abs(q + r) > 7) continue
      const g = new T.Group()
      g.position.set(1.28 * (q + 0.5 * r), 0, 1.109 * r)
      scene.add(g)
      groups.push(g)
    }
  function draw(i: number) {
    const g = groups[i],
      { h, kind } = tiles[i]
    releaseScene(g)
    g.clear()
    sails.delete(i)
    boats.delete(i)
    const y = h * 0.39 - 0.12
    const tile = mesh(
      g,
      new T.CylinderGeometry(0.744, 0.745, 2 + y, 6),
      h === 0 ? 0x159abc : h === 1 ? 0xffcd77 : [0xa9dc60, 0x65bc53, 0xd8a043, 0xe4f5ff][season],
      0,
      y / 2 - 1,
    )
    tile.visible = h > 0
    if (!h) tile.position.y = 0.009 - (2 + y) / 2
    const base = new T.Group()
    base.position.y = Math.max(0.04, y)
    g.add(base)
    function cone(rad: number, height: number, color: number, top: number) {
      return mesh(base, new T.ConeGeometry(rad, height, 7), color, 0, top, 0)
    }
    if (kind === '松树') {
      box(base, 0x77482f, [0.17, 0.65, 0.17], 0, 0.32, 0)
      const color = [0xf89db7, 0x118254, 0xe64d19, 0xc6ebff][season]
      cone(0.51, 0.94, color, 0.86)
      cone(0.42, 0.94, color, 1.26)
      base.scale.setScalar(0.72 + ((i * 17) % 11) / 18)
    } else if (kind === '花田') {
      for (let j = 0; j < 7; j++)
        mesh(
          base,
          new T.DodecahedronGeometry(0.14),
          [0xff7189, 0xffce26, 0xfffaff][j % 3],
          Math.cos(j) * 0.36,
          0.16,
          Math.sin(j) * 0.36,
        )
    } else if (kind === '小屋') {
      box(base, 0xffe2a0, [0.86, 0.72, 0.8], 0, 0.36, 0)
      mesh(base, new T.ConeGeometry(0.84, 0.58, 4), i % 2 ? 0xdd4725 : 0x345493, 0, 0.99, 0).rotation.y =
        Math.PI / 4
      box(base, 0x794127, [0.25, 0.48, 0.05], 0, 0.24, 0.41)
      box(base, 0x70cfea, [0.035, 0.29, 0.34], 0.433, 0.39, 0)
      box(base, 0x934530, [0.16, 0.53, 0.16], 0.24, 1, -0.19)
    } else if (kind === '风车' || kind === '灯塔') {
      mesh(base, new T.CylinderGeometry(0.25, 0.49, 1.86, 10), 0xffefca, 0, 0.93, 0)
      if (kind === '灯塔') {
        for (const h of [0.45, 1.2])
          mesh(base, new T.CylinderGeometry(0.48 - h * 0.12, 0.52 - h * 0.12, 0.31, 10), 0xf34535, 0, h, 0)
        mesh(
          base,
          new T.CylinderGeometry(0.29, 0.29, 0.45, 10),
          new T.MeshBasicMaterial({ color: 0xffec57 }),
          0,
          2,
          0,
        )
        cone(0.45, 0.41, 0xc1332a, 2.4)
      } else {
        cone(0.49, 0.58, 0x943d32, 2.05)
        const rotor = new T.Group()
        base.add(rotor)
        rotor.position.set(0, 1.62, 0.47)
        for (let j = 0; j < 4; j++) {
          const blade = new T.Group()
          rotor.add(blade)
          blade.rotation.z = (j * Math.PI) / 2
          box(blade, 0x6e3524, [0.07, 1.18, 0.06], 0, 0.6, 0)
          box(blade, 0xffe6af, [0.22, 0.79, 0.04], 0.1, 0.79, 0)
        }
        sails.set(i, rotor)
      }
    } else if (kind === '桥梁') {
      for (let j = -2; j <= 2; j++) box(base, 0xb96a35, [0.24, 0.14, 0.82], j * 0.26, 0.18, 0)
      for (const z of [-0.4, 0.4]) box(base, 0x603919, [1.28, 0.08, 0.07], 0, 0.38, z)
    } else if (kind === '帆船') {
      mesh(base, new T.CylinderGeometry(0.55, 0.4, 0.24, 8), 0xae562d, 0, 0.1, 0).scale.z = 0.58
      box(base, 0x552413, [0.04, 1.27, 0.04], 0, 0.76, 0)
      cone(0.43, 1, 0xfff4da, 0.87).scale.z = 0.26
      boats.set(i, base)
    }
    g.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
    })
  }
  function generate() {
    undo.length = 0
    const rand = randomSource(seed++)
    groups.forEach((g, i) => {
      const { x, z } = g.position
      const h = Math.max(
        0,
        Math.round(5.3 - Math.hypot(x, z) * 0.78 + Math.sin(0.85 * x + seed) * 0.74 + rand() - 0.6),
      )
      const kind =
        h > 1
          ? rand() < 0.41
            ? '松树'
            : rand() < 0.29
              ? '小屋'
              : rand() < 0.32
                ? '花田'
                : ''
          : h === 1 && i % 11 === 0
            ? '桥梁'
            : ''
      tiles[i] = { h, kind }
      if (x === 0 && z === 0) tiles[i].kind = '风车'
      if (x === 5.12 && z === 0) tiles[i] = { h: 1, kind: '灯塔' }
      if (x === 0 && z > 6.5 && z < 7) tiles[i] = { h: 0, kind: '帆船' }
      draw(i)
    })
  }
  generate()
  const off = pointer(renderer, camera, {
    tap(ray) {
      const hit = ray.intersectObjects(
        groups.map((g) => g.children[0]),
        false,
      )[0]
      if (!hit) return
      const i = groups.indexOf(hit.object.parent as T.Group),
        tile = tiles[i]
      notice = ''
      undo.push({ i, tile: { ...tile } })
      if (tool === '升高' || tool === '降低') {
        tile.h = T.MathUtils.clamp(tile.h + (tool === '升高' ? 1 : -1), 0, 8)
        if (!tile.h || tile.kind === '帆船') tile.kind = ''
      } else {
        tile.kind = tool === '移除' ? '' : tool
        if (tile.kind === '帆船') tile.h = 0
        else if (tile.kind && tool !== '桥梁') tile.h = Math.max(1, tile.h)
      }
      draw(i)
    },
  })
  return {
    eye: [11, 13, 17],
    target: [0, 1, 0],
    distance: [7, 38],
    maxPolarAngle: 1.39,
    aces: false,
    shadows: true,
    actions: [
      ...tools.map((label) => ({
        label,
        active: () => tool === label,
        run() {
          tool = label
          notice = ''
        },
      })),
      {
        label: '四季',
        run() {
          season = (season + 1) % 4
          tiles.forEach((_, i) => draw(i))
        },
      },
      {
        label: '撤销',
        run() {
          const prev = undo.pop()
          if (prev) {
            tiles[prev.i] = prev.tile
            draw(prev.i)
          }
        },
      },
      { label: '随机', run: generate },
      {
        label: '保存',
        run() {
          save('island', { tiles, season })
          notice = '已保存'
        },
      },
      {
        label: '读取',
        run() {
          const data = read<{ tiles: Tile[]; season: number }>('island')
          if (!data) {
            notice = '暂无存档'
            return
          }
          season = data.season
          undo.length = 0
          data.tiles.forEach((t, i) => {
            tiles[i] = t
            draw(i)
          })
          notice = '已读取'
        },
      },
      {
        label: '导出',
        run() {
          snapshot(renderer, scene, camera, 'island')
        },
      },
    ],
    status: () =>
      seasons[season] + '季 · ' + tool + ' · ' + (notice || tiles.filter((t) => t.h > 0).length + ' 格陆地'),
    update(t) {
      foam.position.x = Math.sin(t * 0.56) * 0.33
      for (const rotor of sails.values()) rotor.rotation.z = -t * 0.95
      for (const [i, b] of boats) b.position.y = 0.08 + 0.065 * Math.sin(t * 2 + i)
    },
    dispose: off,
  }
}
