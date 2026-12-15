import * as T from 'three'
import type { SceneFactory } from '../types'
import { stars } from '../shared/cosmos'

const vertexShader = `
varying vec2 tex;
varying vec3 n,eye;
void main(){
  tex=uv;
  n=normalize(mat3(modelMatrix)*normal);
  vec4 world=modelMatrix*vec4(position,1.);
  eye=cameraPosition-world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`

export const createScene: SceneFactory = async (scene) => {
  const [day, night, clouds] = await Promise.all(
    ['day', 'night', 'clouds'].map(async (file) => {
      const map = await new T.TextureLoader().loadAsync('/assets/earth/' + file + '.jpg')
      map.wrapS = T.RepeatWrapping
      map.anisotropy = 4
      return map
    }),
  )
  scene.background = new T.Color(0x020610)
  stars(scene, 11000)
  const uniforms = {
    day: { value: day },
    night: { value: night },
    clouds: { value: clouds },
    sun: { value: new T.Vector3(-0.93, 0.34, 0.29).normalize() },
    time: { value: 0 },
    vapor: { value: true },
    lights: { value: true },
    haze: { value: true },
  }
  // 在球面法向与太阳方向的点积过零处混合日景和夜景。云层按独立角速度向东漂移。
  const surface = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: `
    uniform sampler2D day,night,clouds;
    uniform float time;
    uniform bool vapor,lights,haze;
    uniform vec3 sun;
    varying vec2 tex;
    varying vec3 n,eye;
    void main(){
      vec3 N=normalize(n), V=normalize(eye);
      float facing=dot(N,sun);
      float daylight=smoothstep(-.19,.2,facing);
      vec3 land=texture2D(day,tex).rgb;
      vec3 cities=texture2D(night,tex).rgb;
      vec2 uvCloud=tex-vec2(.002*time,0.);
      float cloud=vapor?texture2D(clouds,uvCloud).r:0.;
      float shadow=vapor?texture2D(clouds,uvCloud+vec2(.003,.0015)).r:0.;
      float water=smoothstep(.018,.12,land.b-land.r);
      vec3 noon=land*vec3(1.22,1.29,1.48)*(1.-.48*shadow);
      noon+=water*pow(max(0.,dot(normalize(V+sun),N)),75.)*vec3(1.,.88,.69);
      noon=mix(noon,vec3(1.),min(1.,cloud*1.14));
      noon*=.24+.85*sqrt(max(0.,facing));
      vec3 dark=land*vec3(.035,.064,.14)+vec3(.003,.01,.045)+cloud*.037;
      if(lights) dark+=vec3(1.,.63,.23)*pow(max(0.,cities.r-.045),.8)*1.8*(1.-.45*cloud);
      vec3 col=mix(dark,noon,daylight);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
      if(haze) col+=vec3(.12,.52,1.)*rim*(.25+daylight)+vec3(.04,.15,.27)*daylight*.48;
      gl_FragColor=vec4(col,1.);
    }`,
  })
  const planet = new T.Mesh(new T.SphereGeometry(4, 144, 96), surface)
  planet.rotation.y = -2.72
  planet.rotation.z = 0.19
  scene.add(planet)
  const air = new T.Mesh(
    new T.SphereGeometry(4.34, 144, 96),
    new T.ShaderMaterial({
      vertexShader,
      uniforms,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fragmentShader: `
      varying vec3 n,eye;
      uniform vec3 sun;
      void main(){
        float edge=abs(dot(normalize(n),normalize(eye)));
        float glow=pow(clamp(edge*2.58,0.,1.),5.)*(.21+smoothstep(-.5,.6,dot(n,sun)));
        gl_FragColor=vec4(.12,.48,1.,glow);
      }`,
    }),
  )
  scene.add(air)
  let orbit = true
  return {
    eye: [0, 2, 14.7],
    target: [0, 0, 0],
    distance: [5.2, 33],
    aces: false,
    shadows: false,
    actions: [
      {
        label: '自转',
        active: () => orbit,
        run() {
          orbit = !orbit
        },
      },
      {
        label: '云层',
        active: () => uniforms.vapor.value,
        run() {
          uniforms.vapor.value = !uniforms.vapor.value
        },
      },
      {
        label: '夜灯',
        active: () => uniforms.lights.value,
        run() {
          uniforms.lights.value = !uniforms.lights.value
        },
      },
      {
        label: '大气',
        active: () => air.visible,
        run() {
          air.visible = uniforms.haze.value = !air.visible
        },
      },
    ],
    update(seconds, dt) {
      if (orbit) planet.rotation.y += dt * 0.082
      uniforms.time.value = seconds
    },
  }
}
