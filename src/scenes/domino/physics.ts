import RAPIER from '@dimforge/rapier3d'

export const width = 0.76,
  height = 1.45,
  depth = 0.235
export const step = 1 / 90

// 沿曲线按弧长取样，骨牌的局部 Z 轴对齐切线。两种路径使用同一组碰撞参数。
function path(spiral: boolean) {
  const points = []
  if (spiral) {
    for (let a = 0; a < 4.9 * Math.PI;) {
      const r = 6.45 - 0.317 * a
      points.push([r * Math.sin(a), r * Math.cos(a)])
      a += 0.67 / r
    }
  } else {
    for (let row = 0; row < 4; row++) {
      const direction = row % 2 === 0 ? 1 : -1
      const z = 3.9 - row * 2.6
      for (let i = 0; i <= 14; i++) points.push([(i - 7) * 0.67 * direction, z])
      if (row < 3)
        for (let j = 1; j < 6; j++) {
          const a = (j * Math.PI) / 6
          points.push([(4.69 + 1.3 * Math.sin(a)) * direction, z + 1.3 * (Math.cos(a) - 1)])
        }
    }
  }
  return points
}

export function simulation(spiral: boolean) {
  const world = new RAPIER.World({ x: 0, y: -16, z: 0 })
  world.timestep = step
  world.createCollider(RAPIER.ColliderDesc.cuboid(15, 0.1, 15).setTranslation(0, -0.1, 0).setFriction(0.85))
  const points = path(spiral)
  const bodies = points.map(([x, z], i) => {
    const a = points[Math.max(i - 1, 0)]
    const b = points[Math.min(i + 1, points.length - 1)]
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1])
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, height / 2 + 0.001, z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }),
    )
    world.createCollider(RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2).setFriction(0.58), body)
    return body
  })
  return {
    world,
    bodies,
    push() {
      const q = bodies[0].rotation()
      bodies[0].setAngvel({ x: 5 * (1 - 2 * q.y * q.y), y: 0, z: -10 * q.w * q.y }, true)
    },
  }
}
