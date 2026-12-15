import * as T from 'three'
import { box, mesh, shell, type Section } from '../shared/shapes'
import { glow, type finish } from '../shared/finish'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Materials = ReturnType<typeof finish>
type PanelSection = [z: number, startAngle: number, endAngle: number]

const body: T.Vector3Tuple = [1.65, 1.77, 2.19]
const nose: Section[] = [
  [-11.8, 0.008, 0.008, 1.09],
  [-11.77, 0.3, 0.2, 1.1],
  [-11.63, 0.64, 0.4, 1.13],
  [-11.31, 0.96, 0.58, 1.19],
  [-10.8, 1.24, 0.72, 1.26],
  [-10.25, 1.36, 0.82, 1.34],
  [-9.6, 1.45, 0.88, 1.4],
  [-9, 1.49, 1.01, 1.49],
  [-8.25, 1.53, 1.17, 1.62],
  [-7.5, 1.56, 1.32, 1.75],
  [-6.75, 1.6, 1.48, 1.91],
  [-6, 1.62, 1.61, 2.03],
  [-5.3, 1.64, 1.7, 2.12],
  [-4.6, 1.65, 1.75, 2.17],
  [-3.6, ...body],
]

// 将弧形饰板、玻璃、灯组贴在车体外壳上。前后截面之间的插值与外壳相同。
function surface(z: number, a: number, offset: number): T.Vector3Tuple {
  const k = nose.findIndex((section) => section[0] >= z)
  const [z0, w0, h0, y0] = nose[k - 1] ?? nose[nose.length - 1]
  const [z1, w1, h1, y1] = nose[k] ?? [11.35, ...body]
  const t = (z - z0) / (z1 - z0)
  const pow = (x: number) => Math.sign(x) * Math.abs(x) ** 0.55
  return [
    (T.MathUtils.lerp(w0, w1, t) + offset) * pow(Math.cos(a)),
    T.MathUtils.lerp(y0, y1, t) + (T.MathUtils.lerp(h0, h1, t) + offset) * pow(Math.sin(a)),
    z,
  ]
}

function panel(parent: T.Group, material: T.Material, sections: PanelSection[], offset = 0.025) {
  const points = [],
    indices = []
  const steps = 24
  for (const [j, [z, lo, hi]] of sections.entries()) {
    for (let i = 0; i <= steps; i++) {
      points.push(...surface(z, T.MathUtils.lerp(lo, hi, i / steps), offset))
      if (i && j) {
        const n = j * (steps + 1) + i
        indices.push(n - steps - 2, n - steps - 1, n, n - steps - 2, n, n - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  mesh(parent, g, material)
}

function windscreen(car: T.Group, m: Materials) {
  const rim = [
    [-9.24, 0.18],
    [-9.06, 0.52],
    [-8.25, 0.77],
    [-7.5, 0.87],
    [-6.75, 0.94],
    [-6, 0.96],
    [-5.3, 0.95],
    [-4.6, 0.86],
    [-4.25, 0.6],
    [-4.12, 0.08],
  ]
  const wrap = (inset: number): PanelSection[] =>
    rim.map(([z, angle]) => [z, Math.PI / 2 - angle + inset, Math.PI / 2 + angle - inset])
  panel(car, m.trim, wrap(0), 0.038)
  panel(car, m.glass, wrap(0.055).slice(1, -1), 0.062)
  for (const side of [-1, 1]) {
    const edge: PanelSection[] = rim.slice(1, -1).map(([z, a]) => {
      const angle = Math.PI / 2 + side * (a - 0.033)
      return [z, angle - 0.011, angle + 0.011]
    })
    panel(car, m.line, edge, 0.071)
  }
  for (const [z, next] of [
    [-10.8, -10.765],
    [-6.75, -6.72],
    [-4.6, -4.55],
  ]) {
    panel(
      car,
      m.dark,
      [
        [z, -0.65, Math.PI + 0.65],
        [next, -0.65, Math.PI + 0.65],
      ],
      0.028,
    )
  }
}

function sideDetails(half: T.Group, isCab: boolean, m: Materials, neon: boolean, tail: boolean) {
  const start = isCab ? -3.6 : -11.35
  const sideBand = (mat: T.Material, a: number, b: number, offset: number) => {
    const zs = isCab ? nose.slice(4).map((p) => p[0]) : [start]
    zs.push(11.35)
    panel(
      half,
      mat,
      zs.map((z) => [z, a, b]),
      offset,
    )
  }
  sideBand(m.trim, -0.47, -0.048, 0.024)
  sideBand(m.line, -0.161, -0.111, 0.038)
  sideBand(m.accent, -0.42, -0.37, 0.039)
  sideBand(m.alloy, -0.68, -0.58, 0.021)
  if (isCab) {
    panel(
      half,
      m.trim,
      [
        [-10.78, 0.48, 0.51],
        [-10.25, 0.33, 0.67],
        [-9.6, 0.3, 0.59],
        [-9, 0.32, 0.48],
        [-8.62, 0.38, 0.41],
      ],
      0.032,
    )
    for (let i = 0; i < 3; i++) {
      const a = 0.375 + i * 0.076
      panel(
        half,
        tail ? m.accent : m.lamp,
        [
          [-10.41, a + 0.03, a + 0.055],
          [-10.25, a, a + 0.055],
          [-9.6, a - 0.019, a + 0.02],
          [-9.36, a - 0.012, a + 0.002],
        ],
        0.053,
      )
    }
    glow(
      half,
      tail ? '#ff4932' : neon ? '#29eaff' : '#ffddaa',
      tail ? 0.95 : neon ? 1.74 : 1.02,
      ...surface(-10.38, 0.49, 0.095),
    )
    panel(
      half,
      m.trim,
      [
        [-11.43, -0.51, -0.44],
        [-11.15, -0.59, -0.38],
        [-10.8, -0.66, -0.35],
        [-10.25, -0.68, -0.32],
        [-9.6, -0.62, -0.38],
      ],
      0.047,
    )
    for (let i = 0; i < 3; i++) {
      const a = -0.57 + i * 0.07
      panel(
        half,
        m.alloy,
        [
          [-11.1, a, a + 0.028],
          [-10.8, a, a + 0.028],
          [-10.25, a, a + 0.028],
        ],
        0.058,
      )
    }
    panel(
      half,
      m.trim,
      [
        [-6, 0.32, 0.33],
        [-5.3, 0.13, 0.41],
        [-4.6, 0.028, 0.45],
        [-3.6, 0.003, 0.4],
        [-2.85, 0.003, 0.4],
      ],
      0.026,
    )
    panel(
      half,
      m.glass,
      [
        [-5.6, 0.285, 0.32],
        [-5.3, 0.195, 0.37],
        [-4.6, 0.06, 0.405],
        [-3.6, 0.016, 0.35],
        [-3, 0.016, 0.35],
      ],
      0.043,
    )
  }
  // 车窗边缘的密封胶、玻璃和上沿反光各有独立厚度。
  const windows = isCab ? 6 : 10
  const first = isCab ? -2.39 : -10.72
  for (let i = 0; i < windows; i++) {
    const a = first + i * 1.9,
      b = a + 1.65
    const frame = (inset: number): PanelSection[] => [
      [a + inset, 0.045, 0.25],
      [a + 0.12 + inset, 0.002 + inset * 0.09, 0.344 - inset],
      [b - 0.12 - inset, 0.002 + inset * 0.09, 0.344 - inset],
      [b - inset, 0.045, 0.25],
    ]
    panel(half, m.trim, frame(0), 0.025)
    panel(half, m.glass, frame(0.047), 0.043)
    panel(
      half,
      neon ? m.line : m.alloy,
      [
        [a + 0.17, 0.238, 0.26],
        [b - 0.17, 0.238, 0.26],
      ],
      0.056,
    )
  }
  for (const z of [9.05, 10.59])
    panel(
      half,
      m.dark,
      [
        [z, -0.58, 0.57],
        [z + 0.036, -0.58, 0.57],
      ],
      0.05,
    )
  panel(
    half,
    m.trim,
    [
      [9.38, 0.021, 0.31],
      [10.23, 0.021, 0.31],
    ],
    0.055,
  )
  panel(
    half,
    m.glass,
    [
      [9.44, 0.032, 0.279],
      [10.17, 0.032, 0.279],
    ],
    0.062,
  )
  box(half, m.line, [0.04, 0.095, 0.62], 1.692, 2.11, 9.82)
  for (let i = 0; i < 5; i++) {
    const z = 9.6 - i * 2.1
    panel(
      half,
      m.alloy,
      [
        [z - 0.42, -0.31, -0.29],
        [z + 0.42, -0.31, -0.29],
      ],
      0.044,
    )
  }
}

// 合并同材质的小部件，避免每个窗框都单独提交绘制。
function batchParts(group: T.Group) {
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  for (const part of group.children) {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.Material)) continue
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry
    part.updateMatrix()
    geometry.applyMatrix4(part.matrix)
    geometry.deleteAttribute('uv')
    const batch = batches.get(part.material)
    if (batch) batch.push(geometry)
    else batches.set(part.material, [geometry])
  }
  group.remove(...group.children.filter((o) => o instanceof T.Mesh && o.material instanceof T.Material))
  for (const [mat, geometries] of batches) mesh(group, mergeGeometries(geometries), mat)
}

export function carriage(isCab: boolean, m: Materials, neon: boolean, tail = false) {
  const car = new T.Group()
  const profile: Section[] = isCab ? [...nose] : [[-11.35, ...body]]
  profile.push([11.35, ...body])
  shell(car, m.paint, profile, 0.55)
  if (isCab) windscreen(car, m)
  const half = new T.Group()
  sideDetails(half, isCab, m, neon, tail)
  const mid = isCab ? 2 : 0
  box(half, m.dark, [0.87, 0.19, 5], 0.435, 3.94, mid)
  for (let i = 0; i < 15; i++) box(half, m.alloy, [0.74, 0.085, 0.095], 0.39, 4.055, mid - 2.11 + i * 0.3)
  box(half, m.trim, [0.18, 0.13, 12], 0.99, 3.88, 3)
  for (let i = 0; i < 4; i++) box(half, m.dark, [1.55, 2.85, 0.055], 0.775, 2.14, 11.39 + i * 0.09)
  for (const z of [isCab ? -5.88 : -8.22, 8.2]) {
    box(half, m.dark, [1.3, 0.51, 3.2], 0.65, 0.43, z)
    for (const delta of [-1, 1]) {
      for (const [r, x, mat] of [
        [0.42, 1.02, m.trim],
        [0.32, 1.26, m.alloy],
        [0.19, 1.34, m.dark],
        [0.091, 1.39, m.alloy],
      ] as const) {
        mesh(
          half,
          new T.CylinderGeometry(r, r, x === 1.02 ? 0.46 : 0.11, 24),
          mat,
          x,
          0.42,
          z + delta,
        ).rotation.z = Math.PI / 2
      }
    }
  }
  batchParts(half)
  const mirror = half.clone()
  mirror.scale.x = -1
  car.add(half, mirror)
  box(car, m.dark, [2.48, 0.44, isCab ? 17 : 21], 0, 0.53, mid)
  const shade = new T.MeshBasicMaterial({
    color: 0x080c1a,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  })
  mesh(car, new T.PlaneGeometry(3.35, 22.96), shade, 0.18, 0.012, 0).rotation.x = -Math.PI / 2
  return car
}
