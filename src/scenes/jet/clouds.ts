import * as T from 'three'
import { randomSource, texture } from '../shared/finish'

// 多层渐变生成带有亮边和阴影的云团贴图，复用在始终面向相机的精灵上。
function cloudMap(random: () => number) {
  return texture(
    512,
    256,
    (ctx) => {
      for (let i = 0; i < 245; i++) {
        const x = 62 + random() * 388
        const size = Math.sin(((x - 62) / 388) * Math.PI)
        const r = 8 + 23 * random() + size * 36
        const y = 147 - 72 * random() * size + 33 * (i / 245)
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
        gradient.addColorStop(0, '#9981bc')
        gradient.addColorStop(0.56, '#c38ec6dd')
        gradient.addColorStop(0.83, '#ffbbac77')
        gradient.addColorStop(1, '#ffd6b600')
        ctx.fillStyle = gradient
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
      ctx.globalCompositeOperation = 'source-atop'
      const light = ctx.createLinearGradient(0, 20, 0, 235)
      light.addColorStop(0, '#fff0cbdb')
      light.addColorStop(0.42, '#ffaca553')
      light.addColorStop(1, '#503981ec')
      ctx.fillStyle = light
      ctx.fillRect(0, 0, 512, 256)
      ctx.globalCompositeOperation = 'destination-in'
      const fade = ctx.createLinearGradient(0, 0, 0, 256)
      fade.addColorStop(0, 'transparent')
      fade.addColorStop(0.18, 'black')
      fade.addColorStop(0.65, 'black')
      fade.addColorStop(1, 'transparent')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 512, 256)
    },
    1,
  )
}

// 原图的明度代表云的密度。上缘受暖色光照，底部较厚的区域落在冷色阴影中。
function sunsetCloud(alphaMap: T.Texture) {
  const material = new T.SpriteMaterial({ alphaMap, transparent: true, depthWrite: false, fog: true })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `
      float density=texture2D(alphaMap,vAlphaMapUv).g;
      float edge=texture2D(alphaMap,vAlphaMapUv+vec2(.008,.035)).g;
      float light=smoothstep(.14,.86,vAlphaMapUv.y-edge*.68+(density-edge)*1.6);
      diffuseColor.rgb=mix(vec3(.075,.055,.139),vec3(1.24,.40,.17),light);
      diffuseColor.rgb+=vec3(.19,.105,.088)*smoothstep(.25,.52,density);
      diffuseColor.a=smoothstep(.025,.38,density);
    `,
    )
  }
  return material
}

export function createClouds(scene: T.Scene, neon: boolean, textures?: T.Texture[]) {
  const random = randomSource(378)
  const clouds: { cloud: T.Sprite; start: number; width: number; height: number }[] = []
  const maps = textures
    ? textures.map(sunsetCloud)
    : Array.from(
        { length: 4 },
        () =>
          new T.SpriteMaterial({
            map: cloudMap(random),
            color: neon ? 0x6143cb : 0xffffff,
            opacity: neon ? 0.32 : 1,
            depthWrite: false,
            transparent: true,
          }),
      )
  for (let i = 0; i < (textures ? 158 : neon ? 80 : 195); i++) {
    const cloud = new T.Sprite(maps[i % maps.length])
    const width = textures ? 84 + random() * 102 : 47 + random() * 80
    const x = (random() - 0.5) * 470
    cloud.position.set(x, -width * 0.23 - random() * 22 - 4, random() * 480 - 240)
    if (Math.abs(x) > 75 && i % 3 === 0) cloud.position.y += 15 + width * 0.1
    cloud.scale.set(width, width * (0.19 + random() * 0.25), 1)
    scene.add(cloud)
    if (textures) {
      cloud.position.y = -0.203 * width - 21 - random() * 21
      cloud.scale.y = width * (0.37 + random() * 0.2)
      if (Math.abs(x) > 95 && i % 4 === 0) cloud.position.y += width * 0.067
    }
    clouds.push({ cloud, start: cloud.position.z, width, height: cloud.scale.y })
  }

  return (time: number) => {
    for (const { cloud, start, width, height } of clouds) {
      cloud.position.z = ((start + time * 26 + 240) % 480) - 240
      // 在循环边界缩小云团，避免瞬间跳到镜头另一侧。
      cloud.visible = Math.abs(cloud.position.z) < 239
      const fade = T.MathUtils.smoothstep(Math.abs(cloud.position.z), 185, 240)
      cloud.scale.set(width * (1 - fade), height * (1 - fade), 1)
    }
  }
}
