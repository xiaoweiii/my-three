import * as T from 'three'
import type { SceneFactory } from '../types'
import fragmentShader from './lens.glsl?raw'

export const createScene: SceneFactory = (scene) => {
  const uniforms = {
    time: { value: 0 },
    gravity: { value: true },
    disk: { value: true },
    cold: { value: false },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position-cameraPosition;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader,
    }),
  )
  scene.add(sky)
  return {
    eye: [0, 3, 18],
    target: [0, 0, 0],
    distance: [11, 35],
    aces: false,
    shadows: false,
    actions: [
      {
        label: '引力透镜',
        active: () => uniforms.gravity.value,
        run() {
          uniforms.gravity.value = !uniforms.gravity.value
        },
      },
      {
        label: '吸积盘',
        active: () => uniforms.disk.value,
        run() {
          uniforms.disk.value = !uniforms.disk.value
        },
      },
      {
        label: '冷色',
        active: () => uniforms.cold.value,
        run() {
          uniforms.cold.value = !uniforms.cold.value
        },
      },
    ],
    update(t) {
      uniforms.time.value = t
    },
  }
}
