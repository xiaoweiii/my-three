import * as T from 'three'
import { mesh } from './shapes'

export function sky(scene: T.Scene, sunset = false, neon = false) {
  if (neon) {
    scene.add(new T.HemisphereLight(0xacb6ff, 0x8d48ed, 1.54))
    const key = new T.DirectionalLight(0x62daff, 3.25)
    key.position.set(-0.6, 1, -0.8)
    const rim = new T.DirectionalLight(0xff358f, 5.2)
    rim.position.set(0.4, 0.5, 1)
    scene.add(key, rim)
  } else {
    scene.add(new T.HemisphereLight(sunset ? 0xffe0fa : 0xe2efff, sunset ? 0xbfa4ef : 0x9fb8cc, 1.65))
    const sun = new T.DirectionalLight(sunset ? 0xffc18a : 0xfff3df, sunset ? 3.2 : 2.15)
    sun.position.set(sunset ? -1 : -0.45, sunset ? 0.28 : 1, -0.65)
    scene.add(sun)
  }
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { neon: { value: neon }, sunset: { value: sunset } },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 vDirection;
      uniform bool sunset, neon;
      void main() {
        vec3 ray = normalize(vDirection);
        float h = max(0., ray.y);
        vec3 sky = mix(vec3(.89,.97,1.), vec3(.062,.41,.86), smoothstep(-.06,.55,h));
        if (sunset) {
          sky = mix(vec3(1.,.65,.51), vec3(.73,.43,.72), smoothstep(-.08,.18,h));
          sky = mix(sky, vec3(.17,.15,.47), smoothstep(.10,.59,h));
          sky = mix(sky, vec3(.36,.31,.59), smoothstep(0.,.32,-ray.y));
          float d = distance(ray, normalize(vec3(-1.,-.006,.34)));
          sky += vec3(.52,.36,.12)*exp(-d*3.) + vec3(1.,.9,.62)*(1.-smoothstep(.036,.038,d));
        }
        if(neon){
          float v = max(ray.y,0.);
          sky = mix(vec3(.56,.17,.54),vec3(.11,.07,.32),smoothstep(-.05,.20,v));
          sky = mix(sky,vec3(.014,.025,.11),smoothstep(.10,.5,v));
          vec3 sun = sunset ? normalize(vec3(-1.,-.016,.43)) : normalize(vec3(.60,.152,1.));
          float d = distance(ray,sun);
          sky += vec3(.54,.09,.16)*exp(-d*5.);
          float stripe = smoothstep(.09,.19,fract((ray.y+.1)*63.));
          vec3 disk = mix(vec3(1.,.14,.51),vec3(1.,.88,.45),smoothstep(sun.y-.084,sun.y+.08,ray.y));
          sky=mix(sky,disk,(1.-smoothstep(.076,.077,d))*max(stripe,step(sun.y+.008,ray.y)));
          vec3 cell=floor(ray*480.);
          float star=fract(sin(dot(cell,vec3(17.4,48.6,12.7)))*4321.6);
          sky += step(.998,star)*smoothstep(.08,.38,v)*.69;
          sky=mix(sky,vec3(.045,.06,.18),smoothstep(0.,.22,-ray.y));
        }
        gl_FragColor = vec4(sky,1.);
      }`,
  })
  mesh(scene, new T.SphereGeometry(650, 48, 32), material)
}
