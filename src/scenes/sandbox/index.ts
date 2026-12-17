import * as T from 'three'
import R from '@dimforge/rapier3d'
import { mesh } from '../shared/shapes'
import { light, pointer, round, read, save } from '../shared/play'
import { studio, texture } from '../shared/finish'
import { releaseScene } from '../player'
import type { SceneFactory } from '../types'

type Kind = '木箱' | '钢球' | '积木' | '弹簧'
type Item = { kind: Kind; p: T.Vector3Tuple; q: T.Vector4Tuple }
export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  light(scene, 0x151c34)
  studio(scene, true, false)
  scene.background = new T.Color(0x141c33)
  const world = new R.World({ x: 0, y: -9.81, z: 0 })
  world.timestep = 1 / 90
  const table = round(scene, 0x26344e, [16, 0.54, 13], [0, -0.27, 0], 0.22)
  table.receiveShadow = true
  world.createCollider(R.ColliderDesc.cuboid(8, 0.27, 6.5).setTranslation(0, -0.27, 0))
  const grid = new T.GridHelper(16, 16, 0x76dbff, 0x415570)
  grid.position.y = 0.006
  grid.scale.z = 13 / 16
  scene.add(grid)
  const map = texture(256, 256, (c) => {
    c.fillStyle = '#c7763e'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i++) {
      c.fillStyle = 'rgba(92,39,22,' + Math.random() * 0.17 + ')'
      c.fillRect(0, i, 256, 1)
    }
    c.strokeStyle = '#833f1e'
    c.lineWidth = 34
    c.strokeRect(0, 0, 256, 256)
    c.beginPath()
    c.moveTo(10, 10)
    c.lineTo(246, 246)
    c.moveTo(246, 10)
    c.lineTo(10, 246)
    c.stroke()
    c.lineWidth = 22
    c.strokeStyle = '#ffc07b'
    c.strokeRect(13, 13, 230, 230)
    c.stroke()
  })
  const objects = new Map<
    T.Object3D,
    { body: R.RigidBody; kind: Kind; coil?: T.Line; anchor?: R.RigidBody }
  >()
  let selected: T.Object3D | undefined,
    held: T.Object3D | undefined,
    notice = '',
    gravity = 9.81
  function drop(obj: T.Object3D) {
    const entry = objects.get(obj)!
    world.removeRigidBody(entry.body)
    if (entry.anchor) world.removeRigidBody(entry.anchor)
    if (entry.coil) {
      entry.coil.removeFromParent()
      releaseScene(entry.coil)
    }
    obj.removeFromParent()
    if (entry.kind === '木箱') (obj as T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>).material.map = null
    releaseScene(obj)
    objects.delete(obj)
    if (obj === held) held = undefined
    if (obj === selected) selected = undefined
  }
  function add(
    kind: Kind,
    p: T.Vector3Tuple = [Math.random() * 4 - 2, 7, Math.random() * 4 - 2],
    q: T.Vector4Tuple = [0, 0, 0, 1],
  ) {
    if (objects.size >= 90) {
      notice = '已达到 90 件上限'
      return
    }
    const sphere = kind === '钢球' || kind === '弹簧'
    const size: T.Vector3Tuple = kind === '积木' ? [2.65, 0.52, 0.79] : [1.24, 1.24, 1.24]
    const obj = sphere
      ? mesh(
          scene,
          new T.SphereGeometry(0.68, 36, 24),
          new T.MeshStandardMaterial({
            color: kind === '弹簧' ? 0xff3f75 : 0xd3faff,
            metalness: 0.86,
            roughness: 0.15,
          }),
        )
      : round(
          scene,
          kind === '木箱'
            ? new T.MeshPhongMaterial({ map })
            : [0x1cdabe, 0xff6644, 0xffc236, 0x5c83ff][objects.size % 4],
          size,
          p,
          0.055,
        )
    obj.castShadow = obj.receiveShadow = true
    obj.position.set(...p)
    obj.quaternion.set(...q)
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...p)
        .setRotation(obj.quaternion)
        .setCcdEnabled(true),
    )
    const collider = sphere
      ? R.ColliderDesc.ball(0.68)
      : R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
    world.createCollider(
      collider
        .setFriction(0.72)
        .setRestitution(sphere ? 0.45 : 0.04)
        .setDensity(sphere ? 2 : 1),
      body,
    )
    if (kind === '弹簧') {
      const anchor = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(p[0], 7, p[2]))
      world.createImpulseJoint(
        R.JointData.spring(2, 45, 3, new T.Vector3(), new T.Vector3()),
        anchor,
        body,
        true,
      )
      const coil = new T.Line(
        new T.BufferGeometry().setAttribute(
          'position',
          new T.Float32BufferAttribute(new Float32Array(3 * 101), 3),
        ),
        new T.LineBasicMaterial({ color: 0x93efff }),
      )
      coil.frustumCulled = false
      scene.add(coil)
      objects.set(obj, { body, kind, coil, anchor })
    } else objects.set(obj, { body, kind })
  }
  function clear() {
    for (const obj of objects.keys()) drop(obj)
    notice = ''
  }
  function rebuild() {
    clear()
    for (let i = 0; i < 8; i++)
      for (let j = -1; j <= 1; j++)
        add(
          '积木',
          [i % 2 ? j * 0.84 : 0, 0.27 + i * 0.522, i % 2 ? 0 : j * 0.84],
          i % 2 ? [0, Math.SQRT1_2, 0, Math.SQRT1_2] : [0, 0, 0, 1],
        )
    for (let i = 0; i < 3; i++) add('木箱', [-3.25 + (i % 2) * 1.3, 0.635 + Math.floor(i / 2) * 1.26, 1.7])
    add('钢球', [2.9, 0.7, 1.8])
    add('弹簧', [3.25, 4.5, -0.9])
  }
  rebuild()
  const plane = new T.Plane(),
    offset = new T.Vector3(),
    velocity = new T.Vector3()
  let last = 0
  const off = pointer(renderer, camera, {
    start(ray, e) {
      const hit = ray.intersectObjects([...objects.keys()], false)[0]
      if (!hit) return false
      selected = held = hit.object
      notice = ''
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()), hit.point)
      offset.copy(held.position).sub(hit.point)
      objects.get(held)!.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      velocity.setScalar(0)
      last = e.timeStamp
      return true
    },
    move(ray, e) {
      if (!held) return
      const p = ray.ray.intersectPlane(plane, new T.Vector3())
      if (!p) return
      p.add(offset)
      p.y = Math.max(0.65, p.y)
      velocity
        .copy(p)
        .sub(held.position)
        .multiplyScalar(1000 / Math.max(16, e.timeStamp - last))
        .clampLength(0, 18)
      last = e.timeStamp
      objects.get(held)!.body.setTranslation(p, true)
      held.position.copy(p)
    },
    end(_, e) {
      if (!held) return
      const body = objects.get(held)!.body
      body.setBodyType(R.RigidBodyType.Dynamic, true)
      body.setLinvel(e.timeStamp - last < 110 ? velocity : new T.Vector3(), true)
      held = undefined
    },
  })
  let time = 0
  return {
    eye: [10, 9, 15],
    target: [0, 2, 0],
    distance: [6, 32],
    maxPolarAngle: 1.66,
    aces: true,
    shadows: true,
    actions: [
      ...(['木箱', '钢球', '积木', '弹簧'] as const).map((kind) => ({
        label: kind,
        resume: true,
        run() {
          notice = ''
          add(kind)
        },
      })),
      ...[9.81, 1.62, 0].map((g, i) => ({
        label: ['地球', '月球', '零重力'][i],
        active: () => gravity === g,
        run() {
          gravity = g
          world.gravity = { x: 0, y: -g, z: 0 }
          for (const { body } of objects.values()) {
            body.wakeUp()
            if (!g)
              body.setLinvel({ x: Math.random() - 0.5, y: 0.3 + Math.random(), z: Math.random() - 0.5 }, true)
          }
        },
      })),
      {
        label: '旋转',
        run() {
          const b = objects.get(selected ?? [...objects.keys()].at(-1)!)?.body
          if (b) b.setAngvel({ x: 1, y: 6, z: 2 }, true)
        },
      },
      {
        label: '保存',
        run() {
          save(
            'sandbox',
            [...objects].map(([o, { kind }]) => ({
              kind,
              p: o.position.toArray(),
              q: o.quaternion.toArray(),
            })),
          )
          notice = '已保存'
        },
      },
      {
        label: '读取',
        run() {
          const items = read<Item[]>('sandbox')
          if (!items) {
            notice = '暂无存档'
            return
          }
          clear()
          items.forEach((i) => add(i.kind, i.p, i.q))
          notice = '已读取'
        },
      },
      { label: '清空', run: clear },
      { label: '重建', run: rebuild },
    ],
    status: () =>
      objects.size +
      ' 件 · ' +
      (notice || (selected ? '已选' + objects.get(selected)!.kind : '按住抓取 · 松手抛出')),
    update(_, dt) {
      time += dt
      while (time >= world.timestep) {
        world.step()
        time -= world.timestep
      }
      for (const [obj, { body, coil, anchor }] of objects) {
        obj.position.copy(body.translation())
        obj.quaternion.copy(body.rotation())
        if (obj.position.length() > 40) {
          drop(obj)
          continue
        }
        if (coil && anchor) {
          const a = anchor.translation(),
            pos = coil.geometry.getAttribute('position')
          for (let i = 0; i <= 100; i++) {
            const p = obj.position.clone().lerp(a, i / 100)
            pos.setXYZ(i, p.x + 0.14 * Math.cos(i * 0.85), p.y, p.z + 0.14 * Math.sin(i * 0.85))
          }
          pos.needsUpdate = true
        }
      }
    },
    dispose() {
      off()
      map.dispose()
      world.free()
    },
  }
}
