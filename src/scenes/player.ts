import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TrackballControls } from 'three/addons/controls/TrackballControls.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { SceneStyle } from './styles'
import type { SceneFactory, SceneState } from './types'

// 各场景共用相机、帧循环和清理逻辑。场景只负责创建物体和按时间更新位置。
export function mountScene(
  canvas: HTMLCanvasElement,
  createScene: SceneFactory,
  playbackRate: () => number,
  report: (text: string, pad?: Set<string>) => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.shadowMap.type = THREE.PCFShadowMap
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 1000)
  let active: { scene: THREE.Scene; state: SceneState; controls: OrbitControls | TrackballControls } | undefined
  let dirty = true
  let disposed = false
  const input = new AbortController()
  // 暂停时仅响应镜头和编辑操作，避免静止画面仍持续渲染。
  const invalidate = () => {
    dirty = true
  }
  function resizeTrackball(controls: TrackballControls) {
    controls.handleResize()
    // 轨迹球按画布宽度归一化位移，换算成纵向拖过一屏转一圈。
    controls.rotateSpeed = Math.PI * controls.screen.width / Math.max(1, controls.screen.height)
  }

  function createControls(state: SceneState) {
    camera.position.set(...state.eye)
    if (state.freeRotation) {
      // 让相机的上方向随视角一起转，越过顶面和底面时保留连续的拖动方向。
      camera.lookAt(...state.target)
      camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      const controls = new TrackballControls(camera, canvas)
      controls.target.set(...state.target)
      controls.noPan = true
      controls.staticMoving = true
      controls.addEventListener('change', invalidate)
      resizeTrackball(controls)
      return controls
    }
    const controls = new OrbitControls(camera, canvas)
    controls.enablePan = false
    controls.enableDamping = true
    controls.target.set(...state.target)
    return controls
  }
  for (const event of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, invalidate, { capture: true, signal: input.signal })
  }
  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // 竖屏适当增加垂直视野，保留主体两侧的空间。
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.39 * Math.max(1, 1.22 / camera.aspect)))
    camera.updateProjectionMatrix()
    if (active?.controls instanceof TrackballControls) resizeTrackball(active.controls)
    dirty = true
  })
  resize.observe(canvas)
  let seconds = 0
  let previous = performance.now()
  let lastRate = -1
  renderer.setAnimationLoop((now) => {
    const delta = Math.min(Math.max(now - previous, 0), 100) / 1000
    previous = now
    if (!active) return
    const rate = playbackRate()
    if (rate !== lastRate) {
      active.state.onRate?.(rate)
      lastRate = rate
    }
    const { controls } = active
    controls.enabled = active.state.orbit?.() ?? true
    const moved = controls.enabled && controls.update()
    if (!rate && !moved && !dirty) return
    dirty = false
    seconds += delta * rate
    active.state.update(seconds, delta * rate, camera)
    if (active.state.status) report(active.state.status(), active.state.pad)
    if (active.state.render) active.state.render(camera)
    else renderer.render(active.scene, camera)
  })

  return {
    invalidate,
    // 在新场景就绪前保留旧画面。切换风格时保留当前视角。
    async setStyle(next: SceneStyle) {
      const replacement = new THREE.Scene()
      const realistic = next.id === 'real'
      let state: SceneState
      try {
        state = await createScene(replacement, next, renderer, camera)
      } catch (error) {
        releaseScene(replacement)
        throw error
      }
      if (disposed) {
        state.dispose?.()
        releaseScene(replacement)
        return
      }
      const controls = active?.controls ?? createControls(state)
      controls.minDistance = state.distance?.[0] ?? 10
      controls.maxDistance = state.distance?.[1] ?? 65
      if (controls instanceof OrbitControls) {
        controls.minPolarAngle = state.minPolarAngle ?? 0
        controls.maxPolarAngle = state.maxPolarAngle ?? Math.PI
      }
      if (active) {
        active.state.dispose?.()
        releaseScene(active.scene)
      } else {
        controls.update()
        if (controls instanceof OrbitControls) controls.saveState()
      }
      renderer.toneMapping = (state.aces ?? realistic) ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
      renderer.shadowMap.enabled = state.shadows ?? realistic
      active = { scene: replacement, state, controls }
      lastRate = -1
      dirty = true
      return state.actions ?? []
    },
    reset() {
      active?.controls.reset()
      if (active?.controls instanceof TrackballControls) active.controls.target.set(...active.state.target)
      dirty = true
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      input.abort()
      resize.disconnect()
      if (active) {
        active.controls.dispose()
        active.state.dispose?.()
        releaseScene(active.scene)
      }
      renderer.dispose()
    },
  }
}

export function releaseScene(scene: THREE.Object3D) {
  // 克隆的网格共用几何体、材质与贴图，每份资源只释放一次。
  const resources = new Set<{ dispose(): void }>()
  if (scene instanceof THREE.Scene && scene.environment) resources.add(scene.environment)
  if (scene instanceof THREE.Scene && scene.background instanceof THREE.Texture)
    resources.add(scene.background)
  scene.traverse((object) => {
    if (object instanceof Reflector) resources.add(object.getRenderTarget())
    if (object instanceof THREE.Light || object instanceof THREE.InstancedMesh) resources.add(object)
    if (!(
      object instanceof THREE.Mesh ||
      object instanceof THREE.Sprite ||
      object instanceof THREE.Line ||
      object instanceof THREE.Points
    ))
      return
    resources.add(object.geometry)
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      resources.add(material)
      if (material instanceof THREE.ShaderMaterial) {
        for (const uniform of Object.values(material.uniforms)) {
          if (uniform.value instanceof THREE.Texture && !uniform.value.isRenderTargetTexture)
            resources.add(uniform.value)
        }
      }
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) resources.add(value)
      }
    }
  })
  resources.forEach((resource) => resource.dispose())
}
