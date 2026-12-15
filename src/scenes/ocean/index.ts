import * as T from 'three'
import type { SceneFactory } from '../types'
import { sailboat } from './boat'
import fragmentShader from './sky.glsl?raw'

export const createScene: SceneFactory = (scene) => {
  const u = { time: { value: 0 }, wind: { value: 1 }, dusk: { value: false } }
  const vertexShader = `
    varying vec3 world;
    uniform float time,wind;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef WATER
        world.y+=wind*(.092*sin(world.x*1.2+world.z*1.64+time*1.5)+.055*cos(world.z*2.54-time*1.94));
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`
  const sky = new T.Mesh(
    new T.SphereGeometry(380, 48, 24),
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: T.BackSide }),
  )
  // 近景细分，远景逐渐稀疏，避免在地平线浪费顶点。
  const grid = new T.PlaneGeometry(2, 2, 270, 270)
  const pos = grid.getAttribute('position')
  const stretch = (v: number) => v * (14 + 150 * v ** 4)
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, stretch(pos.getX(i)), 0, -stretch(pos.getY(i)))
  const sea = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: u,
      defines: { WATER: 1 },
      side: T.DoubleSide,
    }),
  )
  const boat = sailboat()
  const light = new T.DirectionalLight(0xffbe7b, 2.1)
  light.position.set(-5, 4, 2)
  scene.add(sky, sea, boat, light, new T.HemisphereLight(0xffe0bc, 0x826596, 1.65))
  const strengths = [0.4, 1, 1.9]
  return {
    eye: [0, 2.15, 10],
    target: [0, 1.48, 0],
    maxPolarAngle: 1.59,
    minPolarAngle: 0.45,
    distance: [5.6, 24],
    aces: false,
    shadows: false,
    actions: [
      ...['微风', '乘风', '大浪'].map((label, i) => ({
        label,
        active: () => u.wind.value === strengths[i],
        run() {
          u.wind.value = strengths[i]
        },
      })),
      {
        label: '晚霞',
        active: () => u.dusk.value,
        run() {
          u.dusk.value = !u.dusk.value
        },
      },
      {
        label: '帆船',
        active: () => boat.visible,
        run() {
          boat.visible = !boat.visible
        },
      },
    ],
    update(t) {
      u.time.value = t
      const x = -1.78 + Math.sin(0.25 * t) * 0.49
      const z = 0.28 * Math.cos(t * 0.32)
      const wind = u.wind.value
      const y =
        wind * (0.092 * Math.sin(x * 1.2 + z * 1.64 + t * 1.5) + 0.055 * Math.cos(z * 2.54 - t * 1.94))
      boat.position.set(x, y, z)
      boat.rotation.set(
        0.049 * wind * Math.cos(1.65 * t),
        1.12 + 0.12 * Math.sin(t * 0.34),
        0.07 * wind * Math.sin(1.5 * t),
      )
    },
  }
}
