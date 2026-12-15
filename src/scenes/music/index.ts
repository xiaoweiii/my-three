import * as T from 'three'
import type { SceneFactory } from '../types'
import { stars } from '../shared/cosmos'
import { mesh } from '../shared/shapes'
import { createAudio } from './audio'

export const createScene: SceneFactory = (scene) => {
  scene.background = new T.Color(0x060414)
  const dust = stars(scene, 14500)
  const audio = createAudio()
  const count = 160
  const bars = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), count)
  bars.frustumCulled = false
  scene.add(bars)
  const dummy = new T.Object3D()
  const core = mesh(
    scene,
    new T.IcosahedronGeometry(1.04, 17),
    new T.MeshBasicMaterial({
      color: 0x97faff,
      wireframe: true,
      transparent: true,
      opacity: 0.33,
      blending: T.AdditiveBlending,
    }),
  )
  const pos = core.geometry.getAttribute('position')
  const base = pos.array.slice()
  const orbit = new T.Group()
  scene.add(orbit)
  for (const radius of [1.76, 1.82, 4.52, 4.75]) {
    mesh(
      orbit,
      new T.TorusGeometry(radius, 0.012, 6, 192),
      new T.MeshBasicMaterial({ color: 0x7963ec, transparent: true, opacity: radius > 4 ? 0.4 : 0.9 }),
    )
  }
  const halo = mesh(
    scene,
    new T.PlaneGeometry(12, 12),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;
      void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
      void main(){
        float d=length(v);
        vec3 tint=mix(vec3(.08,.36,1.),vec3(.92,.015,.46),.5+v.x*1.4);
        gl_FragColor=vec4(tint,.7*exp(-d*d*42.)+.26*exp(-abs(d-.2)*18.));
      }`,
    }),
  )
  let radial = true
  const color = new T.Color()
  return {
    eye: [0, 1, 15.7],
    target: [0, 0, 0],
    distance: [5, 26],
    aces: false,
    shadows: false,
    actions: [
      {
        label: '内置音乐',
        active: () => audio.active('builtin'),
        resume: true,
        run: () => audio.play('builtin'),
      },
      {
        label: '导入音频',
        active: () => audio.active('local'),
        audioFile: true,
        resume: true,
        run: (file) => audio.play('local', file),
      },
      {
        label: '环形',
        active: () => radial,
        run() {
          radial = !radial
        },
      },
    ],
    update(t, _, camera) {
      const bins = audio.spectrum()
      const pulse = bins ? bins[3] / 255 : 0.5 + 0.32 * Math.sin(t * 6)
      dust.rotation.y = t * 0.032
      core.rotation.set(0.14 * t, 0.3 * t, 0.21 * t)
      core.scale.setScalar(0.87 + 0.29 * pulse)
      halo.quaternion.copy(camera.quaternion)
      for (let i = 0; i < pos.count; i++) {
        const x = base[3 * i],
          y = base[3 * i + 1],
          z = base[3 * i + 2]
        const s =
          1 + (0.095 + pulse * 0.07) * Math.sin(4 * x + t * 2) * Math.cos(y * 5 + t) * Math.sin(4 * z - t)
        pos.setXYZ(i, x * s, y * s, z * s)
      }
      pos.needsUpdate = true
      orbit.visible = radial
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count
        const f = Math.abs((2 * i) / count - 1)
        // 对数分频使低音也能独立占据多根柱子。
        const level = bins
          ? bins[Math.floor(2 * 440 ** f)] / 255
          : 0.15 +
            0.73 * Math.abs(Math.cos(a * 5 + t) * Math.sin(a * 13 - 2 * t)) +
            0.1 * Math.sin(i * 54 + t * 6)
        const length = 0.06 + level * 2.72
        const x = radial ? Math.sin(a) : (i / count) * 2 - 1
        dummy.position.set(
          x * (radial ? 1.85 + length / 2 : 5.4),
          radial ? Math.cos(a) * (1.85 + length / 2) : length / 2 - 2.35,
          radial ? 0.24 * Math.cos(a * 5 + t) : 1.4,
        )
        dummy.rotation.z = radial ? -a : 0
        dummy.scale.set(radial ? 0.055 : 0.05, length, 0.16)
        dummy.updateMatrix()
        bars.setMatrixAt(i, dummy.matrix)
        bars.setColorAt(i, color.setHSL(0.72 + 0.21 * x, 0.96, 0.55 + 0.34 * level))
      }
      bars.instanceMatrix.needsUpdate = true
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true
    },
    onRate: audio.setRate,
    dispose: audio.dispose,
  }
}
