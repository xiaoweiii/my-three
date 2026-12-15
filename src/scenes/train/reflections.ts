import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// 合并成一个反射平面，避免每段轨道都重复渲染镜像。用平面坐标扰动投影来产生水波。
export function alpineLake(scene: T.Scene) {
  const shader = {
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      time: { value: 0 },
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 reflected;
      varying vec2 lake;
      void main(){
        lake = position.xy;
        reflected = textureMatrix * vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float time;
      varying vec4 reflected;
      varying vec2 lake;
      void main(){
        vec2 p=lake+vec2(.25,-2.)*time;
        float a=sin(p.y*4.+sin(p.x*.84+time)+2.*cos(p.x*.21+p.y*2.6));
        float b=sin(p.y*9.4+2.4*sin(.53*p.x+2.2*p.y+time))*.52;
        float c=cos(p.y*15.9-1.7*p.x+cos(p.y*8.3)+2.*a)*.36;
        vec2 uv = reflected.xy/reflected.w+vec2(c*.004,(a+b+c)*.005);
        vec3 mirror = texture2D(tDiffuse,uv).rgb;
        float fresnel=smoothstep(12.,100.,reflected.w);
        vec3 water=mix(vec3(.012,.23,.27),vec3(.035,.32,.34),a*.22+.5);
        vec3 color=mix(water,mirror*vec3(.76,.94,1.),.36+.46*fresnel);
        color+=.38*smoothstep(1.54,1.92,a+b+c);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }
  const water = new Reflector(new T.PlaneGeometry(900, 900), {
    shader,
    textureWidth: 640,
    textureHeight: 384,
    clipBias: 0.002,
    multisample: 0,
  })
  water.rotation.x = -Math.PI / 2
  water.position.y = -11
  scene.add(water)
  const material = water.material
  if (!(material instanceof T.ShaderMaterial)) throw new Error('湖面反射需要着色器材质')
  return (time: number) => {
    material.uniforms.time.value = time
  }
}
