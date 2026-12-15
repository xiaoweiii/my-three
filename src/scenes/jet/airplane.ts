import * as T from 'three'
import type { SceneStyle } from '../styles'
import { shell, mesh, ellipsoid, box } from '../shared/shapes'
import { finish, glow } from '../shared/finish'

export function airplane(style: SceneStyle) {
  const jet = new T.Group()
  const { paint, trim, wingPaint, alloy, glass, accent, line, lamp, dark } = finish(style)
  const plating = wingPaint()
  const neon = style.id === 'neon'
  const stripes = new T.MeshBasicMaterial({ color: neon ? style.accent : '#ffa04b' })
  shell(
    jet,
    paint,
    [
      [-6, 0.6, 0.49, -0.08],
      [-5.3, 0.76, 0.62, -0.05],
      [-4, 0.98, 0.8, 0],
      [-3, 1.08, 0.88, 0.015],
      [-2, 1.27, 0.92, 0],
      [-0.7, 1.58, 0.9, 0.08],
      [1, 1.9, 0.8, 0.03],
      [2.8, 1.82, 0.72, 0.04],
      [4, 1.55, 0.59, 0.02],
      [6, 0.45, 0.28, 0],
      [6.2, 0, 0, 0],
    ],
    0.86,
  )
  shell(
    jet,
    trim,
    [
      [-8.08, 0.001, 0.001, -0.22],
      [-6, 0.6, 0.49, -0.08],
    ],
    0.86,
  )
  // 驾驶舱下方的拼接环、双色饰带与肩部导流板。
  for (const [z, r, h, y] of [
    [-5.99, 0.61, 0.5, -0.08],
    [-5.85, 0.65, 0.531, -0.07],
    [-5.28, 0.785, 0.64, -0.05],
    [-4.05, 0.99, 0.81, 0],
  ]) {
    shell(
      jet,
      z === -5.85 ? line : alloy,
      [
        [z, r, h, y],
        [z + 0.047, r + 0.01, h + 0.01, y],
      ],
      0.86,
    )
  }
  ellipsoid(jet, trim, [0.78, 0.64, 2.12], 0, 0.61, -3.12)
  ellipsoid(jet, glass, [0.705, 0.69, 1.93], 0, 0.68, -3.12)
  for (const z of [-3.88, -2.05]) {
    const radius = Math.sqrt(1 - ((z + 3.12) / 1.93) ** 2)
    mesh(jet, new T.TorusGeometry(radius * 0.7, 0.042, 6, 40, Math.PI), trim, 0, 0.68, z)
  }

  // 以机身为中轴镜像左右两侧。将翼面轮廓挤出少许厚度。
  for (const side of [-1, 1]) {
    const half = new T.Group()
    half.scale.x = side
    jet.add(half)
    for (const [offset, color] of [
      [0, line],
      [0.095, accent],
    ] as const) {
      const strip = shell(
        half,
        color,
        [
          [-5.6, 0.715, 0.58, -0.06],
          [-5.3, 0.78, 0.64, -0.05],
          [-4, 1, 0.82, 0],
          [-3, 1.1, 0.9, 0.015],
          [-2, 1.29, 0.94, 0],
        ],
        0.86,
        offset + 0.11,
        offset + 0.17,
      )
      strip.material.side = T.DoubleSide
    }
    function wing(points: T.Vector2Tuple[], color: T.Material, thickness: number, y: number, tilt = 0) {
      const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
      const geometry = new T.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: false,
      })
      const pos = geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        geometry.attributes.uv.setXY(i, (pos.getX(i) - 0.9) / 5.72, (3.9 - pos.getY(i)) / 7.6)
      }
      geometry.rotateX(-Math.PI / 2)
      geometry.rotateZ(tilt)
      mesh(half, geometry, color, 0, y)
    }
    wing(
      [
        [0.94, -3.8],
        [2, -1.4],
        [6.55, 2.8],
        [6.52, 3.58],
        [2, 3.18],
        [0.85, 4],
      ],
      plating,
      0.21,
      -0.06,
    )
    wing(
      [
        [2.25, 2.1],
        [6.51, 3.14],
        [6.51, 3.6],
        [2.25, 3.22],
      ],
      trim,
      0.04,
      0.13,
    )
    wing(
      [
        [1.1, 3.18],
        [4.2, 5.22],
        [4.05, 6.12],
        [1.08, 5.52],
      ],
      alloy,
      0.16,
      0.02,
      -0.08,
    )
    wing(
      [
        [6.35, 2.61],
        [6.57, 2.8],
        [6.54, 3.59],
        [6.35, 3.58],
      ],
      trim,
      0.24,
      -0.07,
    )
    // 分段翼缘、翼尖示位灯、嵌入式机械蒙板。
    wing(
      [
        [2, -1.41],
        [6.53, 2.78],
        [6.53, 2.96],
        [2, -1.1],
      ],
      alloy,
      0.057,
      0.12,
    )
    wing(
      [
        [2.3, -0.92],
        [6.37, 2.76],
        [6.37, 2.85],
        [2.3, -0.8],
      ],
      line,
      0.026,
      0.172,
    )
    wing(
      [
        [2.04, -1.24],
        [3.83, 0.67],
        [3.42, 1.84],
        [2.07, 1.58],
      ],
      dark,
      0.09,
      0.135,
    )
    wing(
      [
        [2.08, -1],
        [3.72, 0.71],
        [3.35, 1.73],
        [2.1, 1.51],
      ],
      alloy,
      0.05,
      0.18,
    )
    wing(
      [
        [2.25, 2.35],
        [6.46, 3.31],
        [6.42, 3.39],
        [2.25, 2.52],
      ],
      accent,
      0.024,
      0.18,
    )
    wing(
      [
        [1.78, 3.73],
        [4.12, 5.31],
        [4.12, 5.6],
        [1.78, 4.08],
      ],
      line,
      0.035,
      0.182,
      -0.08,
    )
    for (let i = 0; i < 6; i++) {
      box(half, trim, [0.55, 0.055, 0.074], 2.68, 0.23, 0.52 + i * 0.15).rotation.y = -0.24
    }
    const fin = new T.Group()
    half.add(fin)
    fin.position.set(1.44, 0.36, 0)
    fin.rotation.z = -0.36
    const profile = new T.Shape(
      [
        [-1.8, 0],
        [-4.23, 2.95],
        [-5.28, 2.95],
        [-4.97, 0],
      ].map(([x, y]) => new T.Vector2(x, y)),
    )
    const tail = mesh(fin, new T.ExtrudeGeometry(profile, { depth: 0.16, bevelEnabled: false }), dark)
    tail.rotation.y = Math.PI / 2
    mesh(fin, new T.BoxGeometry(0.18, 0.14, 1.1), trim, 0.08, 2.9, 4.72)
    function tailPanel(points: T.Vector2Tuple[], color: T.Material) {
      const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(-z, y)))
      const panel = mesh(
        fin,
        new T.ExtrudeGeometry(shape, { depth: color === alloy ? 0.18 : 0.2, bevelEnabled: false }),
        color,
        color === alloy ? -0.01 : -0.02,
      )
      panel.rotation.y = Math.PI / 2
    }
    tailPanel(
      [
        [2.24, 0.34],
        [4.25, 2.79],
        [4.92, 2.79],
        [4.36, 0.42],
      ],
      alloy,
    )
    tailPanel(
      [
        [3.5, 1.94],
        [4.21, 2.8],
        [5.25, 2.8],
        [5.18, 2.31],
      ],
      line,
    )
    tailPanel(
      [
        [2.4, 0.43],
        [3.16, 1.37],
        [5.08, 1.1],
        [5.04, 0.84],
      ],
      accent,
    )
    shell(
      half,
      paint,
      [
        [-2, 0, 0, -0.23],
        [-2, 0.65, 0.53, -0.23],
        [-1, 0.83, 0.68, -0.22],
        [2, 0.82, 0.78, -0.15],
        [4.8, 0.75, 0.69, -0.11],
        [5.6, 0.65, 0.61, -0.08],
      ],
      0.72,
    ).position.x = 1.13
    // 深色凹槽和外侧护框。
    shell(
      half,
      alloy,
      [
        [-2.19, 0.655, 0.55, -0.23],
        [-1.89, 0.695, 0.57, -0.23],
      ],
      0.64,
    ).position.x = 1.13
    shell(
      half,
      dark,
      [
        [-2.2, 0.659, 0.548, -0.23],
        [-2.18, 0.57, 0.465, -0.23],
      ],
      0.64,
    ).position.x = 1.13
    ellipsoid(half, trim, [0.57, 0.47, 0.06], 1.13, -0.23, -2.1)
    for (let i = 0; i < 4; i++) {
      box(half, dark, [0.87, 0.044, 0.039], 1.13, -0.5 + 0.17 * i, -2.167)
    }
    for (let i = 0; i < 7; i++) {
      const r = 0.715 - i * 0.024
      const z = 5.7 + i * 0.104
      shell(half, i === 1 ? line : i % 2 ? alloy : dark, [
        [z, r, r * 0.955, -0.08],
        [z + 0.085, r - 0.018, r * 0.955 - 0.018, -0.08],
      ]).position.x = 1.13
    }
    shell(half, trim, [
      [5.5, 0.67, 0.63, -0.08],
      [5.7, 0.7, 0.66, -0.08],
      [6.43, 0.55, 0.52, -0.08],
      [6.43, 0, 0, -0.08],
    ]).position.x = 1.13
    ellipsoid(half, stripes, [0.5, 0.49, 0.105], 1.13, -0.08, 6.45)
    mesh(half, new T.TorusGeometry(0.44, 0.045, 8, 48), lamp, 1.13, -0.08, 6.51)
    glow(half, neon ? style.accent : '#ff712b', 3.8, 1.13, -0.08, 6.81)
    glow(half, neon ? style.secondary : '#ff9c44', 1.65, 6.54, 0.15, 3.19)
    ellipsoid(half, new T.MeshBasicMaterial({ color: 0xffffff }), [0.09, 0.08, 0.14], 6.51, 0.06, 3.16)
  }
  return jet
}

// 在原始 PBR 蒙皮上叠加一组对称的航展涂装。以机身坐标采样，倾斜时颜料不会滑动。
function airshowPaint(material: T.MeshStandardMaterial, worldToJet: T.Matrix4) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.worldToJet = { value: worldToJet }
    shader.vertexShader =
      'uniform mat4 worldToJet; varying vec3 hull;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      hull=(worldToJet*modelMatrix*vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      'varying vec3 hull;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float span=abs(hull.x);
      float band=span-.20*hull.z;
      vec3 gold=vec3(.95,.234,.035);
      if(span>2.6 && hull.z<6.){
        if(band>3.58) diffuseColor.rgb*=.18;
        if((band>3.66&&band<3.73)||(band>3.82&&band<4.09)) diffuseColor.rgb=gold;
      }
      if(hull.y>1.05 && hull.z>3.8){
        float a=hull.y+.17*hull.z;
        if(a>2.3) diffuseColor.rgb*=.22;
        if(a>2.6&&a<2.82) diffuseColor.rgb=gold;
      }
      if(hull.z< -6.42) diffuseColor.rgb*=.38;
      if(hull.z< -6.34 && hull.z> -6.38) diffuseColor.rgb=gold;
      `,
      )
  }
}

export function importedJet(model: T.Group, worldToJet: T.Matrix4) {
  const jet = new T.Group()
  model.rotation.y = Math.PI
  model.position.set(0, -1.94, 0.74)
  for (const part of model.children[0].children) {
    // 资源默认是停放姿态。飞行展示隐藏向下展开的起落架。
    if (part.name.startsWith('gear_')) part.visible = false
  }
  model.traverse((part) => {
    if (
      part instanceof T.Mesh &&
      part.material instanceof T.MeshStandardMaterial &&
      part.material.name === 'skin'
    ) {
      airshowPaint(part.material, worldToJet)
      part.material.color.setRGB(1.14, 1.24, 1.4)
      part.material.roughness = 0.75
    }
  })
  for (const side of [-1, 1]) {
    glow(jet, '#ff8946', 2.22, side * 0.645, -0.08, 8.26)
    glow(jet, side === 1 ? '#8effdb' : '#ff4939', 0.83, side * 5.78, 0.107, 4.51)
  }
  jet.add(model)
  return jet
}
