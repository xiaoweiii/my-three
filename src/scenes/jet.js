import * as T from 'three'
import { shell, mesh, ellipsoid, sky, box } from './shapes'

import { finish, studio, glow, randomSource } from './finish'
import { skyline } from './city'

function airplane(style) {
  const jet = new T.Group()
  const { paint, trim, wing: plating, alloy, glass, accent, line, lamp, dark } = finish(style)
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
    ]) {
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
    function wing(points, color, thickness, y, tilt = 0) {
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
    function tailPanel(points, color) {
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

// 多层渐变生成带有亮边和阴影的云团贴图，复用在始终面向相机的精灵上。
function cloudMap(random) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < 245; i++) {
    const x = 62 + random() * 388
    const size = Math.sin(((x - 62) / 388) * Math.PI)
    const r = 8 + 23 * random() + size * 36
    const y = 147 - 72 * random() * size + 33 * (i / 245)
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
    gradient.addColorStop(0, '#9981bc')
    gradient.addColorStop(0.56, '#c38ec6dd')
    gradient.addColorStop(0.83, '#ffbbac77')
    gradient.addColorStop(1, '#ffd6b600')
    ctx.fillStyle = gradient
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  ctx.globalCompositeOperation = 'source-atop'
  const light = ctx.createLinearGradient(0, 20, 0, 235)
  light.addColorStop(0, '#fff0cbdb')
  light.addColorStop(0.42, '#ffaca553')
  light.addColorStop(1, '#503981ec')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 512, 256)
  ctx.globalCompositeOperation = 'destination-in'
  const fade = ctx.createLinearGradient(0, 0, 0, 256)
  fade.addColorStop(0, 'transparent')
  fade.addColorStop(0.18, 'black')
  fade.addColorStop(0.65, 'black')
  fade.addColorStop(1, 'transparent')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 512, 256)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function positionAt(time) {
  return new T.Vector3(1.7 * Math.sin(time * 0.57), 0.85 * Math.sin(time * 0.93), 0)
}

// 原图的明度代表云的密度。上缘受暖色光照，底部较厚的区域落在冷色阴影中。
function sunsetCloud(alphaMap) {
  const material = new T.SpriteMaterial({ alphaMap, transparent: true, depthWrite: false, fog: true })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `
      float density=texture2D(alphaMap,vAlphaMapUv).g;
      float edge=texture2D(alphaMap,vAlphaMapUv+vec2(.008,.035)).g;
      float light=smoothstep(.14,.86,vAlphaMapUv.y-edge*.68+(density-edge)*1.6);
      diffuseColor.rgb=mix(vec3(.075,.055,.139),vec3(1.24,.40,.17),light);
      diffuseColor.rgb+=vec3(.19,.105,.088)*smoothstep(.25,.52,density);
      diffuseColor.a=smoothstep(.025,.38,density);
    `,
    )
  }
  return material
}

// 在原始 PBR 蒙皮上叠加一组对称的航展涂装。以机身坐标采样，倾斜时颜料不会滑动。
function airshowPaint(material, worldToJet) {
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
function importedJet(model, worldToJet) {
  const jet = new T.Group()
  model.rotation.y = Math.PI
  model.position.set(0, -1.94, 0.74)
  for (const part of model.children[0].children) {
    // 资源默认是停放姿态。飞行展示隐藏向下展开的起落架。
    if (part.name.startsWith('gear_')) part.visible = false
  }
  model.traverse((part) => {
    if (part.material?.name === 'skin') {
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

export function createScene(scene, style, assets) {
  const random = randomSource(378)
  const neon = style.id === 'neon'
  if (!assets) {
    sky(scene, true, neon)
    studio(scene, neon, true)
  }
  scene.fog = new T.FogExp2(neon ? 0x261653 : assets ? 0xfab691 : 0xfaa9bb, assets ? 0.0032 : 0.0036)
  const worldToJet = new T.Matrix4()
  const jet = assets ? importedJet(assets.model, worldToJet) : airplane(style)
  const city = new T.Group()
  if (neon) {
    skyline(city, true)
    scene.add(city)
    for (const z of [-480, 480]) {
      const copy = city.children[0].clone()
      copy.position.z = z
      city.add(copy)
    }
  }
  scene.add(jet)
  const fill = new T.DirectionalLight(neon ? 0xff76ce : 0xe3caff, neon ? 2.4 : assets ? 2.28 : 1.15)
  fill.position.set(2, 4, -2)
  scene.add(fill)
  const clouds = []
  const maps = assets
    ? assets.clouds.map(sunsetCloud)
    : Array.from(
        { length: 4 },
        () =>
          new T.SpriteMaterial({
            map: cloudMap(random),
            color: neon ? 0x6143cb : 0xffffff,
            opacity: neon ? 0.32 : 1,
            depthWrite: false,
            transparent: true,
          }),
      )
  for (let i = 0; i < (assets ? 158 : neon ? 80 : 195); i++) {
    const cloud = new T.Sprite(maps[i % maps.length])
    const width = assets ? 84 + random() * 102 : 47 + random() * 80
    const x = (random() - 0.5) * 470
    cloud.position.set(x, -width * 0.23 - random() * 22 - 4, random() * 480 - 240)
    if (Math.abs(x) > 75 && i % 3 === 0) cloud.position.y += 15 + width * 0.1
    cloud.scale.set(width, width * (0.19 + random() * 0.25), 1)
    scene.add(cloud)
    if (assets) {
      cloud.position.y = -0.203 * width - 21 - random() * 21
      cloud.scale.y = width * (0.37 + random() * 0.2)
      if (Math.abs(x) > 95 && i % 4 === 0) cloud.position.y += width * 0.067
    }
    clouds.push({ cloud, start: cloud.position.z, width, height: cloud.scale.y })
  }

  // 用机翼端点在过去一段时间的位置画出两道弯曲的尾迹。
  const trails = [-1, 1].map((side) => {
    const geometry = new T.BufferGeometry()
    const positions = new T.BufferAttribute(new Float32Array(41 * 6), 3)
    const colors = [],
      indices = []
    for (let i = 0; i <= 40; i++) {
      const k = 2 * i
      colors.push(1, 0.88, 0.86, 0.55 * (1 - i / 40), 1, 0.88, 0.86, 0.55 * (1 - i / 40))
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
    geometry.setAttribute('position', positions)
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    geometry.setIndex(indices)
    const material = new T.MeshBasicMaterial({
      color: neon ? style.accent : 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mesh(scene, geometry, material).frustumCulled = false
    return { side, positions }
  })
  const wingTip = assets ? 5.81 : 6.45
  const bank = (t) => -0.22 - 0.31 * Math.sin(t * 0.78 + 0.5)
  function update(time) {
    city.position.z = ((time * 26 + 240) % 480) - 240
    jet.position.copy(positionAt(time))
    jet.rotation.z = bank(time)
    if (assets) {
      jet.updateMatrix()
      worldToJet.copy(jet.matrix).invert()
    }
    for (const { cloud, start, width, height } of clouds) {
      cloud.position.z = ((start + time * 26 + 240) % 480) - 240
      // 在循环边界缩小云团，避免瞬间跳到镜头另一侧。
      cloud.visible = Math.abs(cloud.position.z) < 239
      const fade = T.MathUtils.smoothstep(Math.abs(cloud.position.z), 185, 240)
      cloud.scale.set(width * (1 - fade), height * (1 - fade), 1)
    }
    for (const { side, positions } of trails) {
      for (let i = 0; i <= 40; i++) {
        const t = time - i * 0.065
        const p = positionAt(t)
        const x = p.x + side * wingTip * Math.cos(bank(t))
        const y = p.y + side * wingTip * Math.sin(bank(t))
        const w = 0.045 + 0.016 * i
        positions.setXYZ(2 * i, x - w, y, (assets ? 4.46 : 3.5) + i * 0.065 * 26)
        positions.setXYZ(2 * i + 1, x + w, y, (assets ? 4.46 : 3.5) + i * 0.065 * 26)
      }
      positions.needsUpdate = true
    }
  }
  return { eye: [16, 5, -13], target: [0, 0, 0], update }
}
