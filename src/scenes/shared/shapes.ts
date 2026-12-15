import * as T from 'three'

type Surface = T.ColorRepresentation | T.Material
export type Section = [z: number, halfWidth: number, halfHeight: number, centerY: number]

export interface Instance {
  position: T.Vector3Tuple
  size: T.Vector3Tuple
  color: T.ColorRepresentation
  yaw?: number
}

export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, color: Surface, x = 0, y = 0, z = 0) {
  const material = color instanceof T.Material ? color : new T.MeshPhongMaterial({ color })
  const object = new T.Mesh(geometry, material)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

export function box(parent: T.Object3D, color: Surface, size: T.Vector3Tuple, ...position: T.Vector3Tuple) {
  return mesh(parent, new T.BoxGeometry(...size), color, ...position)
}

export function ellipsoid(
  parent: T.Object3D,
  color: Surface,
  size: T.Vector3Tuple,
  ...position: T.Vector3Tuple
) {
  const object = mesh(parent, new T.SphereGeometry(1, 32, 20), color, ...position)
  object.scale.set(...size)
  return object
}

// 沿 Z 轴依次连接横截面，得到流线外壳。每个截面为 [z, 半宽, 半高, 中心高度]。
// power 越小，截面越接近圆角矩形。起止角可以只截取其中一段来做玻璃、色带。
export function shell(
  parent: T.Object3D,
  color: Surface,
  sections: Section[],
  power = 1,
  start = -Math.PI / 2,
  end = Math.PI * 1.5,
) {
  const uv: number[] = []
  const vertices: number[] = []
  const faces: number[] = []
  const signedPower = (v: number) => Math.sign(v) * Math.abs(v) ** power
  const n = Math.ceil((80 * (end - start)) / (2 * Math.PI))
  const startZ = sections[0][0]
  const length = sections[sections.length - 1][0] - startZ
  sections.forEach(([z, w, h, y], j) => {
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n
      uv.push((z - startZ) / length, i / n)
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
export function instances(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  items: Instance[],
  material:
    T.MeshLambertMaterial | T.MeshStandardMaterial | T.MeshBasicMaterial = new T.MeshLambertMaterial(),
) {
  const batch = new T.InstancedMesh(geometry, material, items.length)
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
