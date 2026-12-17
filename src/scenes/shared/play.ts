import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mesh } from './shapes'

export function round(
  parent: T.Object3D,
  color: T.ColorRepresentation | T.Material,
  size: T.Vector3Tuple,
  pos: T.Vector3Tuple,
  r = 0.08,
) {
  return mesh(parent, new RoundedBoxGeometry(...size, 2, r), color, ...pos)
}

export function light(scene: T.Scene, bg: number) {
  scene.background = new T.Color(bg)
  const sun = new T.DirectionalLight(0xfff3db, 2.45)
  sun.position.set(6, 12, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.1, far: 40 })
  sun.shadow.normalBias = 0.018
  const rim = new T.DirectionalLight(0xa2d7ff, 1.55)
  rim.position.set(-5, 6, -7)
  scene.add(rim, sun, new T.HemisphereLight(0xffffff, 0xa1b6eb, 1.55))
}

export function snapshot(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, name: string) {
  renderer.render(scene, camera)
  const a = document.createElement('a')
  a.download = name + '.png'
  a.href = renderer.domElement.toDataURL()
  a.click()
}

export function keyboard() {
  const keys = new Set<string>()
  const life = new AbortController()
  const options = { signal: life.signal }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      keys.add(e.code)
    },
    options,
  )
  window.addEventListener('keyup', (e) => keys.delete(e.code), options)
  window.addEventListener('blur', () => keys.clear(), options)
  const down = (code: string, arrow: string) => Number(keys.has(code) || keys.has(arrow))
  return {
    keys,
    x: () => down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
    y: () => down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    dispose: () => life.abort(),
  }
}

export function ground(ray: T.Raycaster, height = 0) {
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -height), new T.Vector3())
}

// 只有命中可编辑对象时才截获手势，空白区域仍可用 OrbitControls 旋转。
type Input = (ray: T.Raycaster, event: PointerEvent, delta: T.Vector2) => void
export function pointer(
  renderer: T.WebGLRenderer,
  camera: T.Camera,
  handlers: {
    start?: (ray: T.Raycaster, event: PointerEvent) => boolean
    move?: Input
    end?: Input
    cancel?: () => void
    tap?: Input
  },
) {
  const canvas = renderer.domElement
  const life = new AbortController()
  const ray = new T.Raycaster(),
    start = new T.Vector2(),
    delta = new T.Vector2()
  const options = { capture: true, signal: life.signal }
  let id = -1,
    grab = false
  function cast(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    )
    delta.set(e.clientX, e.clientY).sub(start)
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (id !== -1 || e.button !== 0) return
      id = e.pointerId
      start.set(e.clientX, e.clientY)
      cast(e)
      grab = handlers.start?.(ray, e) ?? false
      if (grab) {
        e.stopImmediatePropagation()
        canvas.setPointerCapture(id)
      }
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (id !== e.pointerId || !grab) return
      cast(e)
      handlers.move?.(ray, e, delta)
    },
    options,
  )
  function finish(e: PointerEvent) {
    if (id !== e.pointerId) return
    id = -1
    cast(e)
    if (grab) handlers.end?.(ray, e, delta)
    if (e.type === 'pointerup' && delta.length() < 6) handlers.tap?.(ray, e, delta)
    grab = false
  }
  canvas.addEventListener('pointerup', finish, options)
  canvas.addEventListener('pointercancel', finish, options)
  if (handlers.cancel) {
    canvas.addEventListener(
      'lostpointercapture',
      (e) => {
        if (e.pointerId !== id) return
        id = -1
        if (grab) handlers.cancel?.()
        grab = false
      },
      options,
    )
  }
  return () => life.abort()
}

export function save(key: string, data: unknown) {
  localStorage.setItem('play:' + key, JSON.stringify(data))
}
export function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem('play:' + key) ?? 'null')
  } catch {
    return null
  }
}
