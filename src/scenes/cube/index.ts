import * as T from 'three'
import type { SceneFactory } from '../types'
import { light, pointer, round, read, save } from '../shared/play'
import { releaseScene } from '../player'
import { texture } from '../shared/finish'

type Turn = { axis: number; layer: number; sign: number }
const axes = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)]
const inverse = (m: Turn) => ({ ...m, sign: -m.sign })
const dragThreshold = 13
const inLayer = (piece: T.Object3D, move: Turn) =>
  Math.abs(piece.position.getComponent(move.axis) - move.layer) < 0.1

function directionArrow() {
  const map = texture(128, 128, (ctx) => {
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(20, 64)
    ctx.lineTo(108, 64)
    ctx.moveTo(73, 29)
    ctx.lineTo(108, 64)
    ctx.lineTo(73, 99)
    ctx.lineWidth = 27
    ctx.strokeStyle = '#071d34'
    ctx.stroke()
    ctx.lineWidth = 12
    ctx.strokeStyle = '#caffff'
    ctx.stroke()
  })
  const arrow = new T.Mesh(
    new T.PlaneGeometry(0.72, 0.72),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  arrow.visible = false
  return arrow
}

export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  light(scene, 0x151830)
  const root = new T.Group()
  const arrow = directionArrow()
  scene.add(root, arrow)
  let n = 3,
    elapsed = 0,
    running = false,
    won = false,
    challenge = false
  const history: Turn[] = [],
    future: Turn[] = [],
    queue: Turn[] = []
  let scramble = 0
  let turn: { pivot: T.Group; move: Turn; t: number } | undefined
  const stickers: T.Object3D[] = []
  let drag: { face: T.Object3D; normal: T.Vector3; move?: Turn } | undefined
  const dimmed = new Map<T.Color, T.Color>()

  function clearPreview() {
    if (!drag?.move) return
    for (const piece of root.children) {
      if (piece instanceof T.Mesh) piece.material.emissive.setHex(0)
    }
    dimmed.forEach((original, color) => color.copy(original))
    dimmed.clear()
    arrow.visible = false
    drag.move = undefined
  }

  function cancelDrag() {
    clearPreview()
    drag = undefined
  }

  function preview(move: Turn) {
    if (!drag) return
    const previous = drag.move
    if (previous?.axis === move.axis && previous.sign === move.sign) return
    clearPreview()
    drag.move = move
    // 点亮同一层的黑色边框，压暗其他贴纸。松开前不改变方块的变换或历史。
    for (const piece of root.children) {
      if (inLayer(piece, move)) {
        if (piece instanceof T.Mesh) piece.material.emissive.setHex(0x39edff)
      } else {
        for (const face of piece.children) {
          if (!(face instanceof T.Mesh)) continue
          const color: T.Color = face.material.color
          dimmed.set(color, color.clone())
          color.multiplyScalar(0.38)
        }
      }
    }
    const { normal, face } = drag
    const tangent = axes[move.axis].clone().cross(normal).multiplyScalar(move.sign)
    arrow.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(tangent, normal.clone().cross(tangent), normal),
    )
    face.getWorldPosition(arrow.position).addScaledVector(normal, 0.03 * root.scale.x)
    arrow.scale.copy(root.scale)
    arrow.visible = true
  }

  function build(size: number) {
    cancelDrag()
    releaseScene(root)
    root.clear()
    stickers.length = history.length = future.length = queue.length = scramble = 0
    elapsed = 0
    won = running = challenge = false
    turn = undefined
    n = size
    root.scale.setScalar(3 / n)
    const edge = (n - 1) / 2
    for (let x = -edge; x <= edge; x++)
      for (let y = -edge; y <= edge; y++)
        for (let z = -edge; z <= edge; z++) {
          if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== edge) continue
          const piece = round(root, 0x080b13, [0.985, 0.985, 0.985], [x, y, z], 0.085)
          axes.forEach((a, i) => {
            for (const sign of [-1, 1]) {
              if (piece.position.getComponent(i) !== edge * sign) continue
              const dir = a.clone().multiplyScalar(sign)
              const face = round(
                piece,
                [0xff6c12, 0xee183a, 0xffd300, 0xf4faff, 0x2355ff, 0x00cd78][2 * i + Number(sign > 0)],
                [0.84, 0.84, 0.045],
                [0, 0, 0],
                0.022,
              )
              face.position.copy(dir).multiplyScalar(0.494)
              face.quaternion.setFromUnitVectors(axes[2], dir)
              stickers.push(face)
            }
          })
        }
  }
  build(3)
  function start(move: Turn) {
    cancelDrag()
    won = false
    const pivot = new T.Group()
    for (const piece of [...root.children]) {
      if (inLayer(piece, move)) pivot.add(piece)
    }
    root.add(pivot)
    turn = { pivot, move, t: 0 }
  }
  function finish() {
    if (!turn) return
    const { pivot, move } = turn
    pivot.quaternion.setFromAxisAngle(axes[move.axis], (move.sign * Math.PI) / 2)
    for (const piece of [...pivot.children]) {
      piece.position.applyQuaternion(pivot.quaternion).multiplyScalar(2).round().multiplyScalar(0.5)
      piece.quaternion.premultiply(pivot.quaternion).normalize()
      root.add(piece)
    }
    pivot.removeFromParent()
    turn = undefined
  }
  function solved() {
    // 检查每个面的颜色，整颗魔方在空间中转向也视作还原。
    const colors = new Map<string, number>()
    for (const face of stickers) {
      const normal = face.getWorldDirection(new T.Vector3()).round().toArray().join()
      const color = (face as T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>).material.color.getHex()
      if (colors.has(normal) && colors.get(normal) !== color) return false
      colors.set(normal, color)
    }
    return true
  }
  function shuffle() {
    build(n)
    let prev = -1
    for (let i = 0; i < 6 * n; i++) {
      const axis = (prev + 1 + Math.floor(Math.random() * 2)) % 3
      const move = {
        axis,
        layer: Math.floor(Math.random() * n) - (n - 1) / 2,
        sign: Math.random() < 0.5 ? -1 : 1,
      }
      prev = axis
      history.push(move)
      start(move)
      finish()
    }
    scramble = history.length
    challenge = true
  }
  const off = pointer(renderer, camera, {
    start(ray) {
      if (turn || queue.length) return false
      const hit = ray.intersectObjects(stickers, false)[0]
      if (!hit) return false
      drag = { face: hit.object, normal: hit.object.getWorldDirection(new T.Vector3()).round() }
      return true
    },
    move(_, e, d) {
      if (!drag) return
      e.preventDefault()
      if (d.length() < dragThreshold) return clearPreview()
      const { normal, face } = drag
      const piece = face.parent!
      // 将面内两条切线投影到屏幕，选取更接近本次滑动方向的一条。
      const origin = piece.getWorldPosition(new T.Vector3())
      let best = 0,
        axis = 0,
        sign = 1
      axes.forEach((a, i) => {
        if (normal.getComponent(i)) return
        const tangent = a.clone().cross(normal)
        const v = origin.clone().add(tangent).project(camera).sub(origin.clone().project(camera))
        const score = new T.Vector2(v.x * camera.aspect, -v.y).normalize().dot(d)
        if (Math.abs(score) > best) {
          best = Math.abs(score)
          axis = i
          sign = Math.sign(score)
        }
      })
      preview({ axis, layer: piece.position.getComponent(axis), sign })
    },
    cancel: cancelDrag,
    end(_, e, d) {
      // 只提交松手前已经预览过的转层。轻点和回拖不消耗步数，也保留重做栈。
      const move = drag?.move
      cancelDrag()
      if (e.type !== 'pointerup' || !move || d.length() < dragThreshold || turn || queue.length) return
      future.length = 0
      if (won) elapsed = 0
      history.push(move)
      start(move)
      running = true
    },
  })
  const bestKey = () => 'cube' + n
  return {
    eye: [4.8, 4.4, 7],
    target: [0, 0, 0],
    distance: [5, 18],
    freeRotation: true,
    aces: false,
    shadows: false,
    actions: [
      ...[2, 3, 4].map((size) => ({
        label: size + ' 阶',
        active: () => n === size,
        run() {
          build(size)
        },
      })),
      { label: '打乱', resume: true, run: shuffle },
      {
        label: '撤销',
        resume: true,
        run() {
          if (turn || queue.length || history.length <= scramble) return
          const move = history.pop()!
          future.push(move)
          running = true
          start(inverse(move))
        },
      },
      {
        label: '重做',
        resume: true,
        run() {
          if (turn || queue.length || !future.length) return
          const move = future.pop()!
          history.push(move)
          running = true
          start(move)
        },
      },
      {
        label: '自动还原',
        resume: true,
        run() {
          cancelDrag()
          finish()
          challenge = running = won = false
          queue.push(...history.splice(0).reverse().map(inverse))
          future.length = scramble = 0
        },
      },
    ],
    status() {
      const best = read<number>(bestKey())
      return (
        (queue.length ? '还原中' : won ? '已还原' : n + ' 阶') +
        ' · ' +
        (history.length - scramble) +
        ' 步 · ' +
        elapsed.toFixed(1) +
        ' s' +
        (best ? ' · 最快 ' + best.toFixed(1) + ' s' : '')
      )
    },
    update(_, dt) {
      if (!dt && (queue.length || turn?.t)) return
      if (running) elapsed += dt
      if (!turn && queue.length) start(queue.shift()!)
      if (!turn) return
      const { pivot, move } = turn
      turn.t = Math.min(1, turn.t + (dt ? dt * (queue.length ? 10 : 5) : 1))
      pivot.quaternion.setFromAxisAngle(axes[move.axis], move.sign * Math.PI * 0.5 * (1 - (1 - turn.t) ** 3))
      if (turn.t >= 1) {
        finish()
        if (!queue.length && solved()) {
          won = true
          running = false
          if (challenge && elapsed > 0 && elapsed < (read<number>(bestKey()) ?? Infinity))
            save(bestKey(), elapsed)
          challenge = false
        }
      }
    },
    dispose: off,
  }
}
