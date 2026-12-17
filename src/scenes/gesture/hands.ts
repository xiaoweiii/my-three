import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

// 用资源 URL 导入两套运行时。按设备的 SIMD 支持只请求其中一套。
const files = import.meta.glob<string>('../../../node_modules/@mediapipe/tasks-vision/wasm/*', {
  eager: true,
  query: '?url',
  import: 'default',
})
export async function tracker() {
  const name = 'vision_wasm_' + ((await FilesetResolver.isSimdSupported()) ? '' : 'nosimd_') + 'internal'
  const base = '../../../node_modules/@mediapipe/tasks-vision/wasm/' + name
  return HandLandmarker.createFromOptions(
    { wasmLoaderPath: files[base + '.js'], wasmBinaryPath: files[base + '.wasm'] },
    {
      baseOptions: { modelAssetPath: '/assets/hands/hand_landmarker.task' },
      runningMode: 'VIDEO',
      numHands: 2,
    },
  )
}
