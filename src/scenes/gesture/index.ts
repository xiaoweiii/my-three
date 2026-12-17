import * as T from 'three'
import type { SceneFactory } from '../types'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { randomSource } from '../shared/finish'
import { stars } from '../shared/cosmos'
import { pointer } from '../shared/play'
import { createAudio } from '../music/audio'

const forms = ['心形', '星球', '蝴蝶', '文字']
const count = 26000
function shape(id: number, word: string) {
  const random = randomSource(id + 9),
    coords = new Float32Array(count * 3)
  const pixels: number[] = []
  if (id === 3) {
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 240
    const ctx = canvas.getContext('2d')!
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 175px sans-serif'
    ctx.fillText(word, 360, 120, 680)
    const data = ctx.getImageData(0, 0, 720, 240).data
    for (let j = 0; j < data.length; j += 4) if (data[j + 3] > 100) pixels.push(j / 4)
  }
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2,
      s = Math.sin(a),
      c = Math.cos(a)
    let x = 0,
      y = 0,
      z = 0
    if (id === 0) {
      const r = 0.255 * (1 - random() ** 3)
      x = 16 * s ** 3 * r
      y = (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * r + 0.69
      z = (random() - 0.5) * (1.6 - r * 5)
    } else if (id === 1) {
      const lat = Math.acos(2 * random() - 1)
      x = s * Math.sin(lat) * 3.32
      y = Math.cos(lat) * 3.32
      z = c * Math.sin(lat) * 3.32
      if (i % 4 === 0) {
        const r = 4 + random() * 1.4
        x = s * r
        z = c * r
        y = x * 0.33
      }
    } else if (id === 2) {
      const t = a * 12,
        r = (Math.exp(c) - 2 * Math.cos(4 * a) - Math.sin(t / 12) ** 5) * 1.42 * (1 - random() ** 4 * 0.46)
      x = s * r
      y = c * r - 0.65
      z = (random() - 0.5) * 0.35
    } else {
      const j = pixels[Math.floor(random() * pixels.length)] ?? 0
      x = ((j % 720) - 360) / 60
      y = (120 - Math.floor(j / 720)) / 60
      z = random() - 0.5
    }
    coords.set([x, y, z], 3 * i)
  }
  return coords
}

export const createScene: SceneFactory = (scene, _style, renderer, camera) => {
  scene.background = new T.Color(0x07031b)
  stars(scene, 8500)
  const audio = createAudio()
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(shape(0, ''), 3)
  geo.setAttribute('position', pos)
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec3 tint;
      void main(){
        float a=sin(float(gl_VertexID)*14.82);
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((2.2+a*1.45)*16./-p.z,1.,12.);
        tint=mix(vec3(.08,.67,1.),vec3(1.,.045,.32),.5+.48*sin(position.x*.5+position.y*.33+time*.48));
      }`,
    fragmentShader: `varying vec3 tint;void main(){
      vec2 p=gl_PointCoord-.5;
      gl_FragColor=vec4(tint,.75*exp(-dot(p,p)*13.));
    }`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  scene.add(points)
  let form = 0,
    word = 'HELLO',
    dest = shape(0, word),
    zoom = 1,
    spread = 0,
    press = false
  const cursor = new T.Vector3(),
    trail = Array.from({ length: 56 }, () => new T.Vector3())
  const path = new T.Line(
    new T.BufferGeometry().setFromPoints(trail),
    new T.LineBasicMaterial({ color: 0xadffff, blending: T.AdditiveBlending, transparent: true }),
  )
  path.frustumCulled = false
  scene.add(path)
  let fade = 0
  function point(x: number, y: number) {
    const height = 2 * camera.position.z * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    cursor.set((x - 0.5) * height * camera.aspect, (0.5 - y) * height, 0)
    fade = 1
  }
  function move(e: PointerEvent) {
    point(e.clientX / window.innerWidth, e.clientY / window.innerHeight)
  }
  const off = pointer(renderer, camera, {
    start(_, e) {
      press = true
      move(e)
      return true
    },
    move(_, e) {
      move(e)
    },
    end() {
      press = false
      spread = 1.75
    },
  })
  const video = document.createElement('video')
  video.playsInline = true
  video.muted = true
  video.addEventListener('error', () => {
    if (stream) stop()
  })
  let detector: HandLandmarker | undefined,
    stream: MediaStream | undefined,
    disposed = false,
    message = '',
    lastFrame = -1,
    lastCheck = 0
  function stop() {
    stream?.getTracks().forEach((track) => track.stop())
    stream = undefined
    video.srcObject = null
    detector?.close()
    detector = undefined
    message = ''
    press = false
    zoom = 1
  }
  async function toggle() {
    if (stream) {
      stop()
      return
    }
    try {
      message = '等待摄像头授权'
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      })
      if (disposed) {
        stop()
        return
      }
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stop()
        message = '摄像头已关闭'
      })
      video.srcObject = stream
      await video.play()
      if (disposed) return
      message = '正在加载本地手势模型'
      const api = await import('./hands')
      if (disposed) return
      detector = await api.tracker()
      if (disposed) {
        stop()
        return
      }
      message = '请将手掌移入画面'
    } catch (error) {
      stop()
      message =
        error instanceof DOMException && error.name === 'NotAllowedError'
          ? '未授权摄像头，可用鼠标或触摸'
          : '手势不可用，可用鼠标或触摸'
    }
  }
  function detect() {
    const now = performance.now()
    if (!detector || lastFrame === video.currentTime || now - lastCheck < 60 || video.readyState < 2) return
    lastCheck = now
    lastFrame = video.currentTime
    const [hand, other] = detector.detectForVideo(video, now).landmarks
    if (!hand) {
      message = '请将手掌移入画面'
      press = false
      zoom = 1
      return
    }
    point(1 - hand[8].x, hand[8].y)
    const dist = (i: number) => Math.hypot(hand[i].x - hand[0].x, hand[i].y - hand[0].y)
    press = [8, 12, 16, 20].filter((i) => dist(i) < dist(i - 2) * 1.12).length >= 3
    if (!press) spread = 1.25
    zoom = other
      ? T.MathUtils.clamp(Math.hypot(other[9].x - hand[9].x, other[9].y - hand[9].y) * 2.2, 0.48, 1.9)
      : 1
    message = other ? '双手缩放' : press ? '握拳聚拢' : '张掌散开'
  }
  return {
    eye: [0, 0, 14.6],
    target: [0, 0, 0],
    orbit: () => false,
    shadows: false,
    aces: false,
    actions: [
      ...forms.map((label, i) => ({
        label,
        resume: true,
        active: () => form === i,
        run() {
          if (i === 3) {
            const input = window.prompt('输入最多 8 个字符', word)?.trim()
            if (!input) return
            word = Array.from(input).slice(0, 8).join('')
          }
          form = i
          dest = shape(i, word)
          spread = 0.55
        },
      })),
      {
        label: '散开',
        resume: true,
        run() {
          spread = 2.6
        },
      },
      {
        label: '节拍',
        active: () => audio.active('builtin'),
        resume: true,
        run: () => audio.play('builtin'),
      },
      { label: '摄像头', active: () => !!stream, resume: true, run: toggle },
    ],
    status: () => message || forms[form] + ' · 26,000 粒子 · ' + (press ? '聚拢' : '指尖光迹'),
    update(t, dt) {
      if (!dt) return
      try {
        detect()
      } catch {
        stop()
        message = '手势中断，可用鼠标或触摸'
      }
      const bins = audio.spectrum()
      const scale = zoom * (bins ? 1 + bins[3] * 0.0014 : 1 + 0.037 * Math.sin(2 * t))
      mat.uniforms.time.value = t
      const k = 1 - Math.exp(-dt * 8),
        spin = form === 1 ? t * 0.45 : 0.18 * Math.sin(t * 0.8)
      const c = Math.cos(spin),
        s = Math.sin(spin)
      for (let i = 0; i < count; i++) {
        const x = dest[3 * i] * scale,
          y = dest[3 * i + 1] * scale,
          z = dest[3 * i + 2] * scale + (form === 2 ? Math.sin(4 * t) * Math.abs(x) * 0.34 : 0)
        const wave = spread * Math.sin(i * 128.3 + t)
        const tx = press ? cursor.x + x * 0.13 : x * c - z * s + wave * 2,
          ty = press ? cursor.y + y * 0.13 : y + spread * Math.cos(i * 72.5 + t) * 2,
          tz = press ? z * 0.2 : x * s + z * c + wave
        pos.setXYZ(
          i,
          pos.getX(i) + (tx - pos.getX(i)) * k,
          pos.getY(i) + (ty - pos.getY(i)) * k,
          pos.getZ(i) + (tz - pos.getZ(i)) * k,
        )
      }
      spread *= Math.exp(-dt * 1.9)
      pos.needsUpdate = true
      trail.pop()
      trail.unshift(cursor.clone())
      path.geometry.setFromPoints(trail)
      path.material.opacity = fade
      fade *= Math.exp(-3 * dt)
    },
    onRate: audio.setRate,
    dispose() {
      disposed = true
      off()
      stop()
      audio.dispose()
    },
  }
}
