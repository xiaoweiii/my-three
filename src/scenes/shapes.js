import * as T from 'three'

export function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const material = color.isMaterial ? color : new T.MeshPhongMaterial({ color })
  const object = new T.Mesh(geometry, material)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

export function box(parent, color, size, ...position) {
  return mesh(parent, new T.BoxGeometry(...size), color, ...position)
}

export function ellipsoid(parent, color, size, ...position) {
  const object = mesh(parent, new T.SphereGeometry(1, 32, 20), color, ...position)
  object.scale.set(...size)
  return object
}

// 沿 Z 轴依次连接横截面，得到流线外壳。每个截面为 [z, 半宽, 半高, 中心高度]。
// power 越小，截面越接近圆角矩形。起止角可以只截取其中一段来做玻璃、色带。
export function shell(parent, color, sections, power = 1, start = -Math.PI / 2, end = Math.PI * 1.5) {
  const uv = [],
    vertices = [],
    faces = []
  const signedPower = (v) => Math.sign(v) * Math.abs(v) ** power
  const n = Math.ceil((80 * (end - start)) / (2 * Math.PI))
  sections.forEach(([z, w, h, y], j) => {
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n
      uv.push((z - sections[0][0]) / (sections.at(-1)[0] - sections[0][0]), i / n)
      vertices.push(w * signedPower(Math.cos(a)), y + h * signedPower(Math.sin(a)), z)
      if (i && j) {
        const k = j * (n + 1) + i
        faces.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return mesh(parent, geometry, color)
}

// 将重复几何体合为一次绘制，适用于枕木、树木等大量相似物体。
export function instances(parent, geometry, items) {
  const batch = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(), items.length)
  const transform = new T.Object3D()
  items.forEach(({ size, position, color, yaw = 0 }, i) => {
    transform.position.set(...position)
    transform.scale.set(...size)
    transform.rotation.y = yaw
    transform.updateMatrix()
    batch.setMatrixAt(i, transform.matrix)
    batch.setColorAt(i, new T.Color(color))
  })
  parent.add(batch)
  return batch
}

export function sky(scene, sunset = false, neon = false) {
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
