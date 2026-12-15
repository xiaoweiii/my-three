import * as T from 'three'
import { randomSource } from './finish'

// 每座楼共享同一组顶点。根据实例的实际尺寸计算窗格，避免高楼的窗格被纵向拉长。
export function skyline(parent: T.Object3D, flight: boolean) {
  const random = randomSource(53)
  const blocks = []
  const towers = flight ? 320 : 240
  for (let i = 0; i < towers; i++) {
    const distance = flight ? random() * 258 : 54 + random() * 194
    const x = distance * (i % 2 ? 1 : -1)
    const z = random() * 480 - 240
    const w = 6 + random() * 15
    const height = flight ? 20 + random() * 54 : 8 + (distance - 44) * (0.08 + random() * 0.43)
    const bottom = flight ? -91 : -13
    const hue = random()
    blocks.push({ x, z, w, height, bottom, hue })
    if (i % 3 === 0) {
      blocks.push({ x, z, w: w * 0.58, height: 4, bottom: bottom + height, hue })
      blocks.push({ x, z, w: 0.52, height: 10, bottom: bottom + height + 4, hue })
    }
  }
  const material = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 panel;
      varying vec3 face;
      varying float hue, dist;
      void main(){
        vec3 size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        panel=uv*size.xy;
        face=vec3(uv,normal.y);
        hue=instanceColor.x;
        dist=length(p.xyz);
      }`,
    fragmentShader: `
      varying vec2 panel;
      varying vec3 face;
      varying float hue,dist;
      float hash(vec2 p){return fract(sin(dot(p,vec2(73.82,18.49)))*5172.);}
      void main(){
        vec3 light = hue>.76?vec3(1.,.11,.54):hue>.43?vec3(.06,.9,1.):vec3(.57,.36,1.);
        vec3 color=vec3(.024,.032,.105)+vec3(.036,.043,.085)*face.y;
        vec2 g=panel*vec2(1.,.74);
        vec2 tile=fract(g);
        float lit=hash(floor(g)+hue);
        float mask=step(.24,tile.x)*step(.4,tile.y);
        color+=mask*step(.64,lit)*light*lit*.64;
        float strip=min(face.x,1.-face.x);
        if(hue>.57) color+=light*(exp(-strip*90.)+.7*exp(-strip*24.));
        if(hue<.48 && face.y>.88) color+=light*step(.65,tile.y)*.85;
        if(face.z>.5) color=vec3(.065,.064,.155)+light*exp(-min(strip, min(face.y,1.-face.y))*75.);
        color+=light*(1.-smoothstep(.002,.012,1.-face.y));
        gl_FragColor=vec4(mix(color,vec3(.26,.135,.39),smoothstep(18.,270.,dist)),1.);
      }`,
  })
  const city = new T.InstancedMesh(new T.BoxGeometry(), material, blocks.length)
  blocks.forEach(({ x, z, w, height, bottom, hue }, index) => {
    city.setMatrixAt(index, new T.Matrix4().makeScale(w, height, w).setPosition(x, bottom + height / 2, z))
    city.setColorAt(index, new T.Color(hue, 0, 0))
  })
  parent.add(city)
}
