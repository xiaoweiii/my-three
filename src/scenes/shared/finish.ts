import * as T from 'three'
import type { SceneStyle } from '../styles'

type Part = 'train' | 'jet' | 'wing'

// 用固定序列绘制纹理，来回切换风格时图案不漂移。
export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function texture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  anisotropy = 4,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建 2D 画布')
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = anisotropy
  return map
}

function graffiti(ctx: CanvasRenderingContext2D, random: () => number) {
  ctx.fillStyle = '#151333'
  ctx.fillRect(0, 0, 2048, 1024)
  for (let i = 0; i < 76; i++) {
    const color = ['#ff197f', '#32fff1', '#ffe61b', '#7037ff', '#f6f7ff'][i % 5]
    ctx.save()
    ctx.translate(random() * 2400 - 160, random() * 1200 - 100)
    ctx.rotate(-0.4 - random() * 0.65)
    ctx.fillStyle = color
    ctx.strokeStyle = '#17142c'
    ctx.lineWidth = 12
    ctx.beginPath()
    ctx.moveTo(-170, 0)
    ctx.lineTo(90, -24)
    ctx.lineTo(32, 39)
    ctx.lineTo(260, 10)
    ctx.lineTo(-80, 110)
    ctx.lineTo(-32, 56)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    for (let k = 0; k < 40; k++) {
      ctx.beginPath()
      ctx.arc(150 + random() * 132, random() * 120 - 60, random() * 4 + 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  ctx.save()
  ctx.translate(1070, 561)
  ctx.rotate(-0.22)
  ctx.font = 'italic 1000 295px Arial'
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  for (const [width, color] of [
    [47, '#ffffff'],
    [37, '#110a31'],
  ] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.strokeText('RUSH', 0, 0)
  }
  ctx.fillStyle = '#ffed13'
  ctx.fillText('RUSH', 0, 0)
  ctx.restore()
}

// 车体沿纵向展开，机翼按平面投影展开。画在 UV 上的铆钉和接缝会跟随模型运动。
function livery(style: SceneStyle, part: Part) {
  const random = randomSource(2152)
  const neon = style.id === 'neon'
  const map = texture(2048, 1024, (ctx) => {
    const train = part === 'train'
    const wing = part === 'wing'
    ctx.fillStyle = neon ? (train ? '#647394' : '#4c5979') : train ? '#e3e7ee' : '#abb5bb'
    ctx.fillRect(0, 0, 2048, 1024)
    if (style.id === 'street') graffiti(ctx, random)
    else {
      ctx.fillStyle = neon ? '#141930' : '#263646'
      if (wing) {
        ctx.beginPath()
        ctx.moveTo(0, 800)
        ctx.lineTo(1550, 570)
        ctx.lineTo(2050, 920)
        ctx.lineTo(2050, 1000)
        ctx.lineTo(1550, 675)
        ctx.fill()
        ctx.fillStyle = style.accent
        ctx.fillRect(1660, 0, 85, 1024)
        ctx.fillRect(1770, 0, 19, 1024)
      } else {
        for (const y of [0, 1024]) {
          ctx.fillRect(0, y - 164, 2048, 328)
          ctx.fillRect(1240, y - 350, 45, 700)
          ctx.fillRect(1310, y - 350, 12, 700)
        }
        ctx.fillStyle = style.accent
        for (const y of [0, 1024]) ctx.fillRect(0, y - 177, 2048, 13)
      }
    }
    // 细分金属蒙皮、错开的检修盖和成排紧固件。
    for (let y = 0; y < 1024; y += 128) {
      let x = -Math.floor(random() * 196)
      while (x < 2048) {
        const w = 120 + Math.floor(random() * 250)
        ctx.fillStyle = random() > 0.5 ? '#11182713' : '#d0e5ff0f'
        ctx.fillRect(x, y, w, 128)
        ctx.strokeStyle = '#ffffff53'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 2, y + 2, w, 128)
        ctx.strokeStyle = '#101421ad'
        ctx.strokeRect(x, y, w, 128)
        for (let k = 12; k < w - 4; k += 19) {
          ctx.fillStyle = '#0d122699'
          ctx.fillRect(x + k, y + 5, 3, 3)
        }
        if (random() < 0.21) {
          for (let k = 0; k < 7; k++) {
            ctx.fillStyle = '#070e21d9'
            ctx.fillRect(x + 24 + k * 10, y + 32, 6, 47)
            ctx.fillStyle = '#ddecff8a'
            ctx.fillRect(x + 30 + k * 10, y + 32, 2, 47)
          }
        }
        x += w
      }
    }
    if (!wing) {
      for (const [y, m] of [
        [768, 1],
        [256, -1],
      ]) {
        ctx.save()
        ctx.translate(train ? 878 : 570, y - (train ? 65 : 34) * m)
        ctx.scale(m, m)
        ctx.fillStyle = neon ? '#c2ffff' : '#131831'
        ctx.font = 'bold italic 40px Arial'
        ctx.fillText(train ? 'R / 09' : 'VX   07', 0, -33)
        ctx.font = 'bold 12px monospace'
        ctx.fillText('S E R I E S   /   2 0 8 6', 0, -16)
        ctx.restore()
      }
    }
    if (wing && style.id !== 'street') {
      ctx.font = 'italic 900 114px Arial'
      ctx.fillStyle = neon ? '#ddf8ff' : '#172133'
      ctx.fillText('07', 1120, 845)
    }
  })
  map.flipY = false
  return map
}

export function finish(style: SceneStyle, train = false) {
  const neon = style.id === 'neon'
  const metal = (color: T.ColorRepresentation, metalness = 0.56, roughness = 0.32) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const painted = (part: Part) => {
    const mat = metal(0xffffff, style.id === 'street' ? 0.15 : 0.46, neon ? 0.26 : 0.34)
    mat.map = livery(style, part)
    return mat
  }
  const glass = metal(neon ? '#303154' : train ? '#183963' : '#67362e', 0.9, 0.085)
  glass.envMapIntensity = 2.12
  return {
    paint: painted(train ? 'train' : 'jet'),
    wingPaint: () => painted('wing'),
    trim: metal('#141c2a', 0.64, 0.28),
    alloy: metal('#98a3b5', 0.76, 0.24),
    dark: metal('#252c3c', 0.48, 0.48),
    glass,
    line: neon ? new T.MeshBasicMaterial({ color: style.accent }) : metal(style.accent, 0.18, 0.27),
    accent: neon ? new T.MeshBasicMaterial({ color: style.secondary }) : metal(style.secondary, 0.32, 0.36),
    lamp: new T.MeshBasicMaterial({ color: neon ? '#baffff' : '#fffadc' }),
  }
}

// 环境贴图提供随观察角度移动的带状高光，玻璃和金属共用同一份反射环境。
export function studio(scene: T.Scene, neon: boolean, flight: boolean) {
  const env = texture(1024, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512)
    const colors = neon
      ? ['#141238', '#7b70dc', '#fb8be3', '#13244a', '#090a24']
      : flight
        ? ['#444878', '#b093cb', '#ffceb0', '#625267', '#191e35']
        : ['#377aca', '#b2e0ff', '#ffffff', '#415356', '#122239']
    ;[0, 0.31, 0.49, 0.52, 1].forEach((t, i) => g.addColorStop(t, colors[i]))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = neon ? (i % 2 ? '#18faff' : '#ff379f') : '#fff9ee'
      ctx.fillRect(i * 91, 105 + (i % 4) * 38, 56, 9)
      ctx.fillRect(i * 91 + 6, 253, 4, 43)
    }
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = neon ? 1.18 : 0.88
}

export function glow(
  parent: T.Object3D,
  color: T.ColorRepresentation,
  size: number,
  ...position: T.Vector3Tuple
) {
  const map = texture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.15, '#ffffff86')
    g.addColorStop(0.48, '#ffffff26')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  sprite.position.set(...position)
  sprite.scale.setScalar(size)
  sprite.renderOrder = 3
  parent.add(sprite)
}
