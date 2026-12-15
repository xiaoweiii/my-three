import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { SceneFactory } from '../types'
import { randomSource } from '../shared/finish'
import { pavement, street } from './street'

function rainfall(scene: T.Scene) {
  const rand = randomSource(53)
  const vertices = []
  for (let i = 0; i < 4600; i++) {
    const x = rand() * 12 - 6,
      y = rand() * 15,
      z = rand() * 44 - 22
    vertices.push(x, y, z, x, y, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float opacity;
      void main(){
        vec3 p=position;
        float tail=mod(float(gl_VertexID),2.);
        p.y=mod(p.y-time*(10.+fract(p.z)*5.),15.)+.36*tail;
        p.x+=tail*.045;
        vec4 v=modelViewMatrix*vec4(p,1.);
        opacity=(.01+.21*tail)*smoothstep(0.,4.,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){gl_FragColor=vec4(.44,.6,1.,opacity);}`,
  })
  const rain = new T.LineSegments(geo, mat)
  scene.add(rain)
  return rain
}

export const createScene: SceneFactory = (scene, _style, renderer) => {
  scene.background = new T.Color(0x3b225d)
  scene.fog = new T.FogExp2(0x362360, 0.024)
  street(scene)
  const floor = pavement(scene)
  const rain = rainfall(scene)
  const composer = new EffectComposer(renderer)
  composer.setPixelRatio(1)
  const bloom = new UnrealBloomPass(new T.Vector2(512, 320), 0.69, 0.46, 0.46)
  const output = new OutputPass()
  let pass: RenderPass | undefined
  const size = new T.Vector2()
  return {
    eye: [0, 1.7, 7.6],
    target: [0, 2.02, 4],
    distance: [1.25, 3.8],
    minPolarAngle: 0.55,
    maxPolarAngle: 1.82,
    aces: false,
    shadows: false,
    actions: [
      {
        label: '降雨',
        active: () => rain.visible,
        run() {
          rain.visible = !rain.visible
        },
      },
      {
        label: '辉光',
        active: () => bloom.enabled,
        run() {
          bloom.enabled = !bloom.enabled
        },
      },
      {
        label: '积水',
        active: () => floor.wet.value,
        run() {
          floor.wet.value = !floor.wet.value
        },
      },
    ],
    update(t) {
      rain.material.uniforms.time.value = t
      floor.time.value = t
    },
    render(camera) {
      if (!pass) {
        pass = new RenderPass(scene, camera)
        composer.addPass(pass)
        composer.addPass(bloom)
        composer.addPass(output)
      }
      const { clientWidth: w, clientHeight: h } = renderer.domElement
      if (size.x !== w || size.y !== h) {
        size.set(w, h)
        composer.setSize(w, h)
      }
      composer.render()
    },
    dispose() {
      pass?.dispose()
      bloom.dispose()
      output.dispose()
      composer.dispose()
    },
  }
}
