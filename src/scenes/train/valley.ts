import * as T from 'three'
import type { TrainAssets } from '../shared/assets'
import { instances, mesh, type Instance } from '../shared/shapes'
import { randomSource } from '../shared/finish'

// 每一段的两端使用相同的高度函数值，随列车移动时拼缝不会露出来。
export function valley(parent: T.Group, period: number, assets?: TrainAssets) {
  const spruce = assets?.spruce
  const random = randomSource(81)
  const trees: Instance[] = []
  function height(x: number, z: number) {
    const a = (2 * Math.PI * z) / period
    const shore = 47 + 8 * Math.sin(3 * a) + 6 * Math.cos(5 * a)
    const d = Math.abs(x) - shore
    const hills = Math.sin(x * 0.06 + 4 * a) * 3 + Math.cos(8 * a - 0.04 * x) * 4
    const ridge = Math.abs(Math.sin(0.033 * x + 2 * a) * Math.cos(0.017 * x - 3 * a))
    const peak = T.MathUtils.smoothstep(d, 31, 165)
    const detail = Math.cos(0.41 * x + 31 * a) + Math.sin(0.7 * x - 48 * a) + Math.cos(0.24 * x + 13 * a)
    return (
      -12 +
      Math.min(d * 0.44, 11) +
      hills +
      3 * Math.cos(a * 6) +
      peak * (spruce ? 20 + 48 * ridge : 29 + 61 * ridge) +
      detail * (0.38 + peak * 2)
    )
  }
  for (const sign of [-1, 1]) {
    const g = new T.PlaneGeometry(264, period, spruce ? 132 : 88, spruce ? 240 : 160)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position
    const colors = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + sign * 156,
        z = p.getZ(i)
      const y = height(x, z)
      p.setXYZ(i, x, y, z)
      const tint = new T.Color(0xc7c195)
      tint.lerp(new T.Color(0x598455), T.MathUtils.smoothstep(y, -11, -8))
      tint.lerp(new T.Color(0x264957), T.MathUtils.smoothstep(y, -5, 13))
      tint.lerp(new T.Color(0x617293), T.MathUtils.smoothstep(y, 12, 31))
      tint.lerp(new T.Color(0xecf6ff), T.MathUtils.smoothstep(y + random() * 11, 36, 49))
      colors.push(tint.r, tint.g, tint.b)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const ground = new T.MeshLambertMaterial({ vertexColors: true, flatShading: !spruce })
    if (assets) {
      ground.map = assets.ground
      // 草地纹理只覆盖低海拔区域，随顶点颜色逐渐过渡到积雪。
      ground.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          vec3 grass=texture2D(map,vMapUv).rgb;
          diffuseColor.rgb*=mix(grass*2.6+vec3(.10,.14,.15),vec3(1.),smoothstep(.10,.42,vColor.b));
        `,
        )
      }
    }
    mesh(parent, g, ground)
    for (let i = 0; i < (spruce ? 5500 : 2600); i++) {
      const x = sign * (36 + random() * 85),
        z = period * (random() - 0.5)
      const y = height(x, z)
      if (y < -10.2 || y > 10 || Math.sin(z * 0.06 + x * 0.22) + random() < -0.28) continue
      const h = 3 + random() * 6,
        w = h * (0.13 + 0.08 * random())
      const color = new T.Color(0x102e38).lerp(new T.Color(0x39735d), random())
      trees.push({ position: [x, y + h * 0.5 - 1.22, z], size: [w, h, w], color, yaw: random() * 3 })
    }
  }
  if (spruce) {
    forest(parent, trees, spruce)
    return
  }
  const pine = new T.ConeGeometry(1, 1, 5, 7, true).toNonIndexed()
  const pos = pine.attributes.position
  // 逐层错开枝叶边缘，保留低多边形轮廓。
  for (let i = 0; i < pos.count; i++) {
    const v = Math.round((0.5 - pos.getY(i)) * 7)
    const r = [1, 1.61, 0.81, 1.42, 0.74, 1.23, 0.88, 1.04][v]
    pos.setX(i, pos.getX(i) * r)
    pos.setZ(i, pos.getZ(i) * r)
  }
  pine.computeVertexNormals()
  instances(parent, pine, trees)
}

// 湖面用场景坐标采样波纹。通过周期化坐标让水面反光自然衔接。
export function lake(parent: T.Group, period: number, neon: boolean) {
  const material = new T.ShaderMaterial({
    uniforms: { neon: { value: neon }, period: { value: period } },
    vertexShader: `
      varying vec2 p;
      varying vec3 viewPosition;
      void main(){
        p=position.xz;
        vec4 view=modelViewMatrix*vec4(position,1.);
        viewPosition=view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      varying vec2 p;
      varying vec3 viewPosition;
      uniform float period;
      uniform bool neon;

      void main(){
        float dist=length(viewPosition);
        float a=6.2831853*p.y/period;
        float ripple=sin(402.*a+sin(p.x*1.8)+4.*cos(p.x*.5+94.*a));
        ripple+=.7*sin(841.*a+2.4*sin(.77*p.x+117.*a));
        float spec=smoothstep(1.37,1.65,ripple);
        vec3 col=mix(vec3(.034,.45,.56),vec3(.11,.69,.77),.5+.26*sin(.15*p.x+8.*a)+ripple*.12);
        col+=spec*vec3(.45,.53,.48);
        if(neon){
          float l=p.x*.23+.16*ripple;
          float r=.5+.5*sin(l+sin(l*1.31)+5.*a);
          float t=smoothstep(.29,.99,r)*(.14+.06*ripple+spec*.27);
          col=vec3(.036,.036,.123)+mix(vec3(.05,.7,1.),vec3(1.,.064,.53),.5+.5*sin(l*.58))*t;
        }
        vec3 haze=neon?vec3(.26,.135,.39):vec3(.64,.86,.95);
        gl_FragColor=vec4(mix(col,haze,smoothstep(26.,265.,dist)),1.);
      }`,
  })
  const surface = new T.PlaneGeometry(620, period)
  surface.rotateX(-Math.PI / 2)
  mesh(parent, surface, material, 0, -11, 0)
}

// 远景树木使用云杉模型正交渲染的透明贴图，交叉平面保证从侧面也能看到树冠。
function forest(parent: T.Group, trees: Instance[], spruce: T.Texture) {
  const mat = new T.MeshBasicMaterial({ map: spruce, side: T.DoubleSide, alphaTest: 0.28 })
  const batch = new T.InstancedMesh(new T.PlaneGeometry(), mat, trees.length * 2)
  const temp = new T.Object3D()
  trees.forEach(({ position, size, yaw = 0 }, index) => {
    const [x, y, z] = position
    const h = size[1] * 1.4
    temp.position.set(x, y + size[1] * 0.2 - 0.5, z)
    temp.scale.set(0.53 * h, h, 1)
    for (let j = 0; j < 2; j++) {
      temp.rotation.y = yaw + (j * Math.PI) / 2
      temp.updateMatrix()
      batch.setMatrixAt(index * 2 + j, temp.matrix)
      batch.setColorAt(index * 2 + j, new T.Color(1.1 + yaw * 0.32, 1.32 + yaw * 0.23, 1.65 + yaw * 0.18))
    }
  })
  parent.add(batch)
}
