import * as T from 'three'
import type { SceneFactory } from '../types'
import { randomSource } from '../shared/finish'
import { stars } from '../shared/cosmos'

export const createScene: SceneFactory = (scene) => {
  scene.background = new T.Color(0x03040f)
  stars(scene, 9000)
  const random = randomSource(592)
  const count = 145000
  const polar = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 2)
  // 粒子只上传一次。半径、旋臂和散布参数在顶点着色器内变成空间位置。
  const gaussian = () =>
    Math.sqrt(-2 * Math.log(Math.max(0.0001, random()))) * Math.cos(random() * Math.PI * 2)
  for (let i = 0; i < count; i++) {
    const r = 9 * random() ** 1.52
    polar.set([r, gaussian() * (0.16 + 0.44 * Math.exp(-r)), gaussian() * (0.12 + 0.46 / (r + 0.85))], 3 * i)
    seeds.set([random(), random()], 2 * i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(polar, 3))
  geo.setAttribute('seed', new T.BufferAttribute(seeds, 2))
  const u = { time: { value: 0 }, arms: { value: 4 }, tint: { value: 0 }, size: { value: 1 } }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec2 seed;
      uniform float time,arms,size;
      varying float distanceOut,bright;
      void main(){
        float r=position.x;
        float a=floor(seed.x*arms)*6.283185/arms+position.z+2.65*log(1.+r)+time*(.052+.15/(r+.65));
        vec3 p=vec3(cos(a)*r,position.y*(.42+r*.12),sin(a)*r);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        distanceOut=r/9.;
        bright=pow(seed.y,8.);
        gl_PointSize=clamp((1.1+bright*6.)*size*16./-v.z,1.,24.);
      }`,
    fragmentShader: `
      varying float distanceOut,bright;
      uniform float tint;
      void main(){
        float d=2.*length(gl_PointCoord-.5);
        float falloff=exp(-d*d*6.)+.32*exp(-d*d*1.8);
        vec3 inner=mix(vec3(1.,.43,.16),vec3(.24,.89,1.),tint);
        vec3 outer=mix(vec3(.14,.34,1.),vec3(.9,.085,.32),tint);
        vec3 color=mix(inner,outer,smoothstep(.06,.68,distanceOut));
        color+=vec3(.44,.15,.38)*sin(distanceOut*3.14);
        gl_FragColor=vec4(color,falloff*(.09+.39*bright)*(1.-smoothstep(.74,1.,distanceOut)));
      }`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  scene.add(points)
  return {
    eye: [0, 7.4, 16],
    target: [0, 0, 0],
    distance: [3, 40],
    aces: false,
    shadows: false,
    actions: [
      ...[2, 4, 6].map((n) => ({
        label: n + ' 条旋臂',
        active: () => u.arms.value === n,
        run() {
          u.arms.value = n
        },
      })),
      {
        label: '变色',
        active: () => !!u.tint.value,
        run() {
          u.tint.value = 1 - u.tint.value
        },
      },
    ],
    update(time, _, camera) {
      u.time.value = time
      u.size.value = Math.min(1.55, Math.max(0.68, camera.aspect))
    },
  }
}
