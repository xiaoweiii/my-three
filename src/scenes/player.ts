import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { SceneStyle } from './styles'
import type { SceneFactory, SceneState } from './types'

// 各场景共用相机、帧循环和清理逻辑。场景只负责创建物体和按时间更新位置。
export function mountScene(canvas: HTMLCanvasElement, createScene: SceneFactory, playbackRate: () => number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.shadowMap.type = THREE.PCFShadowMap
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 1000)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.minDistance = 10
  controls.maxDistance = 65
  let active: { scene: THREE.Scene; state: SceneState } | undefined
  let dirty = true
  let disposed = false
  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // 竖屏适当增加垂直视野，保留主体两侧的空间。
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.39 * Math.max(1, 1.22 / camera.aspect)))
    camera.updateProjectionMatrix()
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
    const moved = controls.update()
    if (!rate && !moved && !dirty) return
    dirty = false
    seconds += delta * rate
    active.state.update(seconds, delta * rate, camera)
    if (active.state.render) active.state.render(camera)
    else renderer.render(active.scene, camera)
  })

  return {
    invalidate() {
      dirty = true
    },
    // 在新场景就绪前保留旧画面。切换风格时保留当前视角。
    async setStyle(next: SceneStyle) {
      const replacement = new THREE.Scene()
      const realistic = next.id === 'real'
      let state: SceneState
      try {
        state = await createScene(replacement, next, renderer)
      } catch (error) {
        releaseScene(replacement)
        throw error
      }
      if (disposed) {
        state.dispose?.()
        releaseScene(replacement)
        return
      }
      controls.minDistance = state.distance?.[0] ?? 10
      controls.maxDistance = state.distance?.[1] ?? 65
      controls.minPolarAngle = state.minPolarAngle ?? 0
      controls.maxPolarAngle = state.maxPolarAngle ?? Math.PI
      if (active) {
        active.state.dispose?.()
        releaseScene(active.scene)
      } else {
        controls.target.set(...state.target)
        camera.position.set(...state.eye)
        controls.update()
        controls.saveState()
      }
      renderer.toneMapping = (state.aces ?? realistic) ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
      renderer.shadowMap.enabled = state.shadows ?? realistic
      active = { scene: replacement, state }
      lastRate = -1
      dirty = true
      return state.actions ?? []
    },
    reset() {
      controls.reset()
      dirty = true
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      resize.disconnect()
      controls.dispose()
      if (active) {
        active.state.dispose?.()
        releaseScene(active.scene)
      }
      renderer.dispose()
    },
  }
}

function releaseScene(scene: THREE.Scene) {
  // 克隆的网格共用几何体、材质与贴图，每份资源只释放一次。
  const resources = new Set<{ dispose(): void }>()
  if (scene.environment) resources.add(scene.environment)
  if (scene.background instanceof THREE.Texture) resources.add(scene.background)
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
