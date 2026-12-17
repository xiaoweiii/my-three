import * as T from 'three'
import type { SceneFactory } from '../types'
import { releaseScene } from '../player'
import { stars } from '../shared/cosmos'
import { mesh } from '../shared/shapes'
import { texture } from '../shared/finish'
import { ground, pointer, read, save } from '../shared/play'

type Body = { x: number; z: number; vx: number; vz: number; m: number; star: boolean; color: number }
const colors = [0x47deff, 0xff8663, 0xa88aff, 0xffc963, 0x5effbc]
export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  scene.background = new T.Color(0x030419)
  stars(scene, 17500)
  scene.add(new T.AmbientLight(0xa7c7ff, 0.85))
  const system = new T.Group()
  scene.add(system)
  let g = 1,
    mass = 1,
    index = 0,
    mode = '行星',
    trails = true,
    merges = 0,
    notice = ''
  const bodies: Body[] = []
  const visuals = new Map<Body, { orb: T.Group; line: T.Line; points: T.Vector3[] }>()
  const radius = (b: Body) => 0.32 * Math.cbrt(b.m)
  function add(b: Body) {
    if (bodies.length >= 60) {
      notice = '天体上限 60'
      return
    }
    const orb = new T.Group()
    const r = radius(b)
    const ball = mesh(
      orb,
      new T.SphereGeometry(r, 40, 24),
      b.star ? new T.MeshBasicMaterial({ color: 0xfff4ae }) : b.color,
    )
    if (b.star) {
      const map = texture(256, 256, (c) => {
        const grad = c.createRadialGradient(128, 128, 1, 128, 128, 128)
        grad.addColorStop(0, '#ffffff')
        grad.addColorStop(0.21, '#ffb634')
        grad.addColorStop(0.34, '#ff640055')
        grad.addColorStop(1, '#ff360000')
        c.fillStyle = grad
        c.fillRect(0, 0, 256, 256)
      })
      const glow = new T.Sprite(
        new T.SpriteMaterial({ map, depthWrite: false, blending: T.AdditiveBlending }),
      )
      glow.scale.setScalar(r * 9)
      orb.add(glow, new T.PointLight(0xffd999, 160, 50, 1.7))
    } else if (b.m >= 2) {
      mesh(
        orb,
        new T.RingGeometry(r * 1.38, r * 2.2, 72),
        new T.MeshBasicMaterial({ color: b.color, side: T.DoubleSide, transparent: true, opacity: 0.68 }),
      ).rotation.x = 1.05
    }
    ball.rotation.y = 0.3
    orb.position.set(b.x, 0, b.z)
    const geo = new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute(new Float32Array(3 * 400), 3),
    )
    geo.setDrawRange(0, 0)
    const line = new T.Line(
      geo,
      new T.LineBasicMaterial({ color: b.color, transparent: true, opacity: 0.65 }),
    )
    line.frustumCulled = false
    system.add(orb, line)
    bodies.push(b)
    visuals.set(b, { orb, line, points: [] })
  }
  function remove(b: Body) {
    const v = visuals.get(b)!
    for (const obj of [v.orb, v.line]) {
      obj.removeFromParent()
      releaseScene(obj)
    }
    visuals.delete(b)
    bodies.splice(bodies.indexOf(b), 1)
  }
  function clear() {
    ;[...bodies].forEach(remove)
    merges = 0
    notice = ''
  }
  function reset() {
    clear()
    g = 1
    add({ x: 0, z: 0, vx: 0, vz: 0, m: 100, color: 0xffbb44, star: true })
    for (let i = 0; i < 5; i++) {
      const r = 3 + i * 1.52,
        a = i * 2.4 + 0.24,
        v = Math.sqrt(100 / r)
      const b = {
        x: r * Math.cos(a),
        z: r * Math.sin(a),
        vx: -v * Math.sin(a),
        vz: v * Math.cos(a),
        m: i === 3 ? 2 : 0.48 + i * 0.13,
        color: colors[i],
        star: false,
      }
      add(b)
      for (let j = 0; j < 230; j++) {
        const angle = a + (j * 2 * Math.PI) / 230
        visuals.get(b)!.points.push(new T.Vector3(r * Math.cos(angle), 0, r * Math.sin(angle)))
      }
    }
  }
  reset()
  // 对称地累加万有引力。碰撞时用总动量计算合并后的速度。
  function step(dt: number) {
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i]
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j],
          dx = b.x - a.x,
          dz = b.z - a.z,
          r = Math.hypot(dx, dz)
        if (r < radius(a) + radius(b)) {
          const m = a.m + b.m
          const avg = (x: number, y: number) => (x * a.m + y * b.m) / m
          const merged = {
            m,
            vx: avg(a.vx, b.vx),
            vz: avg(a.vz, b.vz),
            x: avg(a.x, b.x),
            z: avg(a.z, b.z),
            star: a.star || b.star,
            color: a.m > b.m ? a.color : b.color,
          }
          remove(a)
          remove(b)
          add(merged)
          merges++
          return
        }
        const force = (g * dt) / (r * r * r)
        a.vx += dx * force * b.m
        a.vz += dz * force * b.m
        b.vx -= dx * force * a.m
        b.vz -= dz * force * a.m
      }
    }
    for (const b of bodies) {
      b.x += b.vx * dt
      b.z += b.vz * dt
    }
  }
  const arrow = new T.ArrowHelper(new T.Vector3(1, 0, 0), new T.Vector3(), 1, 0xffef81)
  scene.add(arrow)
  arrow.visible = false
  let origin: T.Vector3 | null = null
  const off = pointer(renderer, camera, {
    start(ray) {
      if (mode === '观察') return false
      origin = ground(ray)
      return !!origin
    },
    move(ray) {
      const p = ground(ray)
      if (!origin || !p) return
      const d = p.sub(origin).clampLength(0.01, 8)
      arrow.position.copy(origin)
      arrow.setLength(d.length())
      arrow.setDirection(d.normalize())
      arrow.visible = true
    },
    end(ray, e) {
      arrow.visible = false
      const p = ground(ray)
      if (!p || !origin || e.type === 'pointercancel') return
      const v = p.sub(origin).multiplyScalar(1.5).clampLength(0, 12)
      add({
        x: origin.x,
        z: origin.z,
        vx: v.x,
        vz: v.z,
        m: mode === '恒星' ? mass * 35 : mass,
        star: mode === '恒星',
        color: colors[index],
      })
      notice = ''
    },
  })
  let sample = 0
  return {
    eye: [0, 17, 19],
    target: [0, 0, 1.3],
    distance: [5, 60],
    maxPolarAngle: 1.24,
    aces: false,
    shadows: false,
    actions: [
      ...['行星', '恒星', '观察'].map((label) => ({
        label,
        active: () => mode === label,
        run() {
          mode = label
          notice = ''
        },
      })),
      {
        label: '质量',
        run() {
          mass = mass === 1 ? 3 : mass === 3 ? 0.3 : 1
        },
      },
      {
        label: '颜色',
        run() {
          index = (index + 1) % colors.length
        },
      },
      {
        label: '引力',
        run() {
          g = g === 1 ? 2 : g === 2 ? 0.4 : 1
        },
      },
      {
        label: '轨迹',
        active: () => trails,
        run() {
          trails = !trails
        },
      },
      {
        label: '保存',
        run() {
          save('universe', { g, bodies })
          notice = '已保存'
        },
      },
      {
        label: '读取',
        run() {
          const data = read<{ g: number; bodies: Body[] }>('universe')
          if (!data) {
            notice = '暂无存档'
            return
          }
          clear()
          g = data.g
          data.bodies.forEach(add)
          notice = '已读取'
        },
      },
      { label: '清空', run: clear },
      { label: '重建', run: reset },
    ],
    status: () =>
      (notice || bodies.length + ' 颗 · 合并 ' + merges) +
      ' · G ×' +
      g +
      ' · ' +
      ['蓝', '红', '紫', '金', '绿'][index] +
      ' · 质量 ' +
      (mode === '恒星' ? mass * 35 : mass),
    update(_, dt) {
      const steps = Math.ceil(dt * 100)
      for (let i = 0; i < steps; i++) step(dt / steps)
      sample += dt
      for (const [b, { orb, line, points }] of visuals) {
        orb.position.set(b.x, 0, b.z)
        line.visible = trails
        if (Math.hypot(b.x, b.z) > 120) {
          remove(b)
          continue
        }
        if (sample < 0.035 && line.geometry.drawRange.count > 0) continue
        points.push(orb.position.clone())
        if (points.length > 400) points.shift()
        const attr = line.geometry.getAttribute('position')
        points.forEach((p, i) => attr.setXYZ(i, p.x, p.y, p.z))
        attr.needsUpdate = true
        line.geometry.setDrawRange(0, points.length)
      }
      if (sample >= 0.035) sample = 0
    },
    dispose: off,
  }
}
