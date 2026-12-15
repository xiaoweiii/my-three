import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

// 两个场景共用相机、帧循环和清理逻辑。场景只负责创建物体和按时间更新位置。
export function mountScene(canvas, createScene, playbackRate, demoId) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.shadowMap.type = THREE.PCFShadowMap
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 1000)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.minDistance = 10
  controls.maxDistance = 65
  let scene, update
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
  renderer.setAnimationLoop((now) => {
    const delta = Math.min(Math.max(now - previous, 0), 100) / 1000
    previous = now
    if (!scene) return
    const rate = playbackRate()
    const moved = controls.update()
    if (!rate && !moved && !dirty) return
    dirty = false
    seconds += delta * rate
    update(seconds)
    renderer.render(scene, camera)
  })

  return {
    // 在新场景就绪前保留旧画面。只在写实模式下载对应示例的本地素材。
    async setStyle(next) {
      const replacement = new THREE.Scene()
      const realistic = next.id === 'real' && ['train', 'jet'].includes(demoId)
      let assets, state
      try {
        if (realistic) {
          const { loadAssets, daylight } = await import('./assets')
          if (disposed) return
          assets = await loadAssets(renderer, demoId)
          daylight(replacement, assets, demoId === 'jet')
        }
        state = createScene(replacement, next, assets)
      } catch (error) {
        releaseScene(replacement)
        throw error
      }
      if (disposed) {
        releaseScene(replacement)
        return
      }
      controls.maxPolarAngle = state.maxPolarAngle ?? Math.PI
      if (scene) releaseScene(scene)
      else {
        controls.target.set(...state.target)
        camera.position.set(...state.eye)
        controls.update()
        controls.saveState()
      }
      renderer.toneMapping = realistic ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
      renderer.shadowMap.enabled = realistic
      scene = replacement
      update = state.update
      dirty = true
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
      if (scene) releaseScene(scene)
      renderer.dispose()
    },
  }
}

function releaseScene(scene) {
  const resources = new Set(scene.environment ? [scene.environment] : [])
  scene.traverse((object) => {
    if (object.isReflector) resources.add(object.getRenderTarget())
    if (object.shadow) resources.add(object.shadow)
    if (object.isInstancedMesh) resources.add(object)
    if (object.geometry) resources.add(object.geometry)
    for (const material of [object.material].flat()) {
      if (!material) continue
      resources.add(material)
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value)
      }
    }
  })
  resources.forEach((resource) => resource.dispose())
}
