import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import basisJS from 'three/addons/libs/basis/basis_transcoder.js?url'
import basisWasm from 'three/addons/libs/basis/basis_transcoder.wasm?url'

// tevy 的 GLB 用 Meshopt 压缩网格，用 KTX2 压缩贴图。解码器跟随 three 版本打包。
async function loadModel(renderer, name) {
  const paths = { 'basis_transcoder.js': basisJS, 'basis_transcoder.wasm': basisWasm }
  const manager = new T.LoadingManager().setURLModifier((url) => paths[url] ?? url)
  const ktx = new KTX2Loader(manager).detectSupport(renderer)
  try {
    const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.loadAsync('/assets/models/' + name + '.glb')
    return gltf.scene
  } finally {
    ktx.dispose()
  }
}

async function concrete() {
  const loader = new T.TextureLoader()
  const [map, normalMap, roughnessMap] = await Promise.all(
    ['color', 'normal', 'roughness'].map(async (name) => {
      const texture = await loader.loadAsync('/assets/textures/concrete_' + name + '.jpg')
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.anisotropy = 4
      return texture
    }),
  )
  // 只有颜色贴图需要 sRGB 解码。法线和粗糙度通道直接作为数值使用。
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, normalMap, roughnessMap, normalScale: new T.Vector2(0.68, 0.68) })
}

async function colorMap(name, repeatX = 1, repeatY = 1) {
  const map = await new T.TextureLoader().loadAsync('/assets/textures/' + name)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatY)
  map.anisotropy = 4
  return map
}

export async function loadAssets(renderer, demoId) {
  const train = demoId === 'train'
  const sky = train ? 'kloofendal_48d_partly_cloudy' : 'qwantani_sunset'
  const [model, environment, bridge, spruce, ground, gravel, clouds] = await Promise.all([
    loadModel(renderer, train ? 'high-speed-train' : 'stealth-fighter'),
    new HDRLoader().loadAsync('/assets/hdr/' + sky + '_puresky_2k.hdr'),
    train ? concrete() : null,
    train ? colorMap('spruce.png') : null,
    train ? colorMap('aerial_grass_rock.jpg', 9, 16) : null,
    train ? colorMap('gravel_stones.jpg', 2, 1) : null,
    train
      ? null
      : Promise.all(
          ['03', '05', '06'].map((n) =>
            new T.TextureLoader().loadAsync('/assets/textures/cloud' + n + '.jpg'),
          ),
        ),
  ])
  environment.mapping = T.EquirectangularReflectionMapping
  return { model, environment, bridge, spruce, ground, gravel, clouds }
}

export function daylight(scene, assets, flight) {
  const { environment } = assets
  scene.environment = scene.background = environment
  const rotation = flight ? -2.12 : 1.6
  scene.backgroundRotation.y = scene.environmentRotation.y = rotation
  if (flight) scene.backgroundRotation.z = scene.environmentRotation.z = 0.162
  scene.backgroundIntensity = flight ? 0.155 : 1.02
  scene.environmentIntensity = flight ? 0.76 : 0.59
  const sun = new T.DirectionalLight(flight ? 0xffbc80 : 0xfff2d8, flight ? 5.1 : 2.55)
  sun.position.set(...(flight ? [-24, 6, 10] : [-12, 22, -13]))
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  const size = flight ? 10 : 18
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 70 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.024
  sun.shadow.bias = -0.0003
  scene.add(sun)
  assets.model.traverse((node) => {
    if (!node.isMesh) return
    const glass = ['glass', 'canopy_glass'].includes(node.material.name)
    node.castShadow = !glass
    node.receiveShadow = true
    if (glass) {
      // 透明玻璃保留座舱轮廓，并避免实时透射产生额外整帧绘制。
      const m = node.material
      m.transmission = 0
      m.transparent = true
      m.opacity = flight ? 0.82 : 0.93
      m.color.set(flight ? 0x956137 : 0x153351)
      m.metalness = 0.72
      m.roughness = 0.13
      m.envMapIntensity = 1.65
    }
  })
}
