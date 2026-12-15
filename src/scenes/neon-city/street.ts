import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { randomSource, texture } from '../shared/finish'
import { mesh, instances, type Instance } from '../shared/shapes'

export function pavement(scene: T.Scene) {
  const floor = new Reflector(new T.PlaneGeometry(200, 200), {
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        time: { value: 0 },
        wet: { value: true },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 reflection;
        varying vec2 street;
        void main(){
          street=position.xy;
          reflection=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec4 reflection;
        varying vec2 street;
        uniform sampler2D tDiffuse;
        uniform bool wet;
        uniform float time;
        float hash(vec2 p){
          vec3 a=fract(p.xyx*.1031);
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        void main(){
          vec2 p=street;
          float grain=hash(floor(p*85.));
          float ripple=sin(65.*p.y+sin(18.*p.x)+time*2.)*.003;
          float wobble=sin(3.*p.y+4.*sin(p.x*6.+p.y*24.))*.014;
          vec2 uv=reflection.xy/reflection.w;
          vec3 mirror=texture2D(tDiffuse,uv+vec2(ripple,wobble+grain*.025)).rgb;
          float line=step(abs(abs(p.x)-3.4),.039)+step(abs(p.x),.045)*step(.56,fract(.21*p.y));
          float zebra=step(abs(p.y-3.),1.)*step(.45,fract(p.x*1.45))*step(abs(p.x),3.2);
          vec3 color=vec3(.011,.011,.033)*(.6+grain)+vec3(.13,.085,.04)*line+vec3(.12,.12,.18)*zebra;
          if(wet)color+=mirror*(.38+grain*.32);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    },
  })
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const mat = floor.material as T.ShaderMaterial
  return mat.uniforms
}

const ads = ['夜航', '電気街', '星云', '遊戯場', 'ラーメン', '未来', '星港', '月光']
const colors = ['#ff2e8c', '#2aefff', '#ff9552', '#bf63ff', '#16ffea', '#ff3672', '#3ca8ff', '#ff5cda']
function sign(i: number) {
  const map = texture(192, 640, (c) => {
    c.fillStyle = '#0d0820'
    c.fillRect(0, 0, 192, 640)
    c.strokeStyle = c.shadowColor = c.fillStyle = colors[i]
    c.lineWidth = 7
    c.shadowBlur = 18
    c.strokeRect(10, 10, 172, 620)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 126px sans-serif'
    const letters = ads[i].split('')
    letters.forEach((s, j) => c.fillText(s, 96, 44 + ((j + 0.5) * 510) / letters.length))
    c.font = 'bold 30px monospace'
    c.fillText('NEO 0' + (i + 1), 96, 582)
  })
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, color: new T.Color(2, 2, 2) })
}

export function street(scene: T.Scene) {
  const rand = randomSource(845)
  const panels = ads.map((_, i) => sign(i))
  const windows = texture(512, 1024, (c) => {
    c.fillStyle = '#090c20'
    c.fillRect(0, 0, 512, 1024)
    for (let j = 0; j < 28; j++) {
      for (let i = 0; i < 12; i++) {
        c.fillStyle = rand() < 0.76 ? '#171b34' : rand() < 0.7 ? '#427aa7' : '#b04483'
        c.fillRect(i * 43 + 3, j * 37 + 3, 33, 19)
      }
    }
  })
  const towers: Instance[] = [],
    lights: Instance[] = []
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    lights.push({ position: [x, y, z], size: [w, h, d], color })
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const z = 55 - i * 6
      const h = 14 + rand() * 21
      const index = (i * 3 + (side === 1 ? 2 : 5)) % 8
      const color = colors[index]
      towers.push({ position: [side * 10, h / 2, z], size: [8, h, 5.93], color: '#ffffff' })
      block(side * 5.41, 1.5, z, 1.21, 3, 5.9, '#111027')
      block(side * 5.32, 3.08, z, 1.78, 0.12, 5.98, color)
      block(side * 4.95, 0.09, z, 2.3, 0.18, 6, '#29213a')
      // 同一条街交替布置灯箱、百叶窗、橱窗和遮阳棚。
      const shutter = i % 4 === (side === 1 ? 0 : 2)
      for (let j = 0; j < 5; j++) {
        block(
          side * 4.79,
          1.36,
          z - 2.25 + j * 1.09,
          0.06,
          2.15,
          0.96,
          shutter ? '#17172e' : j % 3 === 0 ? color : '#282247',
        )
      }
      if (shutter) {
        for (let j = 0; j < 14; j++) block(side * 4.72, 0.37 + j * 0.15, z, 0.08, 0.025, 5.34, '#433754')
      } else {
        for (let j = 0; j < 4; j++) block(side * 4.72, 0.47 + j * 0.31, z, 0.09, 0.031, 5.62, '#10091f')
        for (let j = 0; j < 7; j++) block(side * 4.72, 1.32, z + j * 0.8 - 2.4, 0.08, 2.23, 0.053, '#090421')
      }
      block(side * 4.37, 2.68, z, 0.94, 0.24, 5.65, '#1b1832')
      block(side * 3.9, 2.61, z, 0.04, 0.025, 5.64, color)
      if (i % 2 === 0) {
        block(side * 3.95, 1.93, z + 2.84, 0.081, 3.67, 0.081, '#080c16')
        block(side * 3.58, 3.74, z + 2.84, 0.82, 0.094, 0.17, '#080c16')
        block(side * 3.43, 3.68, z + 2.84, 0.52, 0.057, 0.14, '#fff6cf')
      }
      block(side * 4.78, 2.28, z, 0.12, 0.13, 5.7, '#06091a')
      block(side * 4.13, 0.2, z, 0.073, 0.046, 5.7, color)
      const py = 5.35 + rand() * 3.6
      mesh(scene, new T.PlaneGeometry(1.32, 4.37), panels[index], side * 4.27, py, z).rotation.y =
        -side * 0.36
      block(side * 5.36, py + 1.93, z - 0.18, 1.65, 0.08, 0.09, '#20132c')
      block(side * 5.87, 10, z - 2.84, 0.13, 20, 0.05, color)
      if (i % 3 === 1) {
        const curve = new T.QuadraticBezierCurve3(
          new T.Vector3(-6, 10, z),
          new T.Vector3(0, 5, z + 0.7),
          new T.Vector3(6, 9, z),
        )
        mesh(scene, new T.TubeGeometry(curve, 20, 0.031, 4), new T.MeshBasicMaterial({ color: 0x040715 }))
      }
    }
  }
  for (const dir of [-1, 1])
    for (let i = 0; i < 25; i++) {
      const height = 18 + rand() * 44
      towers.push({
        position: [rand() * 50 - 25, height / 2, dir * (66 + rand() * 26)],
        size: [6, height, 6],
        color: '#ffffff',
      })
    }
  for (const dir of [-1, 1]) {
    const z = dir * 31
    block(0, 5.1, z, 12, 0.74, 1.9, '#0e0a26')
    block(0, 4.82, z - dir, 12, 0.066, 0.09, '#ff247f')
    block(0, 5.95, z - dir, 12, 0.08, 0.08, '#28ceff')
    for (let j = -9; j <= 9; j++) block(j * 0.61, 5.64, z - dir, 0.035, 0.63, 0.03, '#181427')
  }
  instances(scene, new T.BoxGeometry(), towers, new T.MeshBasicMaterial({ map: windows }))
  instances(scene, new T.BoxGeometry(), lights, new T.MeshBasicMaterial())
}
