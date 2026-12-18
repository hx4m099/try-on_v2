import { MathUtils, Vector3 } from "three"

const { clamp, smoothstep } = MathUtils
const vec = () => new Vector3()

// Shoulder-width coordinates keep the same clearances in front and profile.
// X points to the wearer's left, Z points out through the chest.
export class BodyContacts {
  constructor() {
    this.order = 0
    this.local = Array.from({ length: 6 }, vec)
    this.scratch = vec()
    this.nearest = vec()
    this.parts = Array.from({ length: 4 }, () => ({ axis: vec() }))
  }

  fit(p, center, rotation, width, height, loose) {
    this.width = width
    this.center = center
    this.rotation = rotation
    this.inverse = rotation.clone().invert()
    this.height = height / width
    const q = this.local
    for (let i = 0; i < 6; i++)
      q[i]
        .copy(p[11 + i])
        .sub(center)
        .applyMatrix4(this.inverse)
        .divideScalar(width)
    const observed = q.slice(2).map((v) => v.z)
    const radius = loose ? 0.185 : 0.165
    const depth = 0.345 + radius
    // Sample the entire forearm, not just its endpoints. Move a crossing
    // sleeve around the rib cage without pulling a hanging arm forward.
    for (let i = 0; i < 2; i++) {
      const a = q[2 + i],
        b = q[4 + i]
      const weight =
        a.x * b.x > 0
          ? 1 - smoothstep(Math.min(Math.abs(a.x), Math.abs(b.x)), 0.42, 0.565)
          : 1
      if (!weight) continue
      const front = a.z + b.z >= -0.08 ? 1 : -1
      for (const t of [0, 1, 0.5, 0.25, 0.75]) {
        const point = this.scratch.lerpVectors(a, b, t)
        const overlap =
          1 -
          (point.x / (0.47 + radius)) ** 2 -
          (Math.max(0, point.y + 0.12, -this.height - point.y) / 0.36) ** 2
        if (overlap <= 0) continue
        const need = depth * Math.sqrt(overlap) - front * point.z
        if (need <= 0) continue
        const amount = (front * weight * need) / ((1 - t) ** 2 + t * t)
        a.z += (1 - t) * amount
        b.z += t * amount
      }
    }

    // Closest projected approach. Keep the previously leading sleeve when
    // landmark depths are ambiguous instead of swapping on every frame.
    let best = Infinity,
      tA = 0,
      tB = 0
    const dx = q[5].x - q[3].x,
      dy = q[5].y - q[3].y
    for (let n = 0; n <= 12; n++) {
      const u = n / 12
      const point = this.scratch.lerpVectors(q[2], q[4], u).sub(q[3])
      const v = clamp(
        (point.x * dx + point.y * dy) / Math.max(0.0001, dx * dx + dy * dy),
        0,
        1,
      )
      const dist = (point.x - v * dx) ** 2 + (point.y - v * dy) ** 2
      if (dist < best) {
        best = dist
        tA = u
        tB = v
      }
    }
    const gap = radius * 1.78
    if (best > gap * gap * 1.6) this.order = 0
    if (best < gap * gap) {
      const diff =
        MathUtils.lerp(q[2].z, q[4].z, tA) - MathUtils.lerp(q[3].z, q[5].z, tB)
      const lead =
        MathUtils.lerp(observed[0], observed[2], tA) -
        MathUtils.lerp(observed[1], observed[3], tB)
      if (!this.order || Math.abs(lead) > 0.13) this.order = lead >= 0 ? 1 : -1
      const push = Math.max(0, Math.sqrt(gap * gap - best) - diff * this.order)
      const sign = q[2].z + q[3].z < 0 ? -1 : 1
      const first = this.order === sign ? 0 : 1
      q[2 + first].z += sign * push
      q[4 + first].z += sign * push
    }
    for (let i = 0; i < 4; i++) {
      const joint = p[13 + i]
      const corrected = this.scratch
        .copy(q[2 + i])
        .multiplyScalar(width)
        .applyMatrix4(rotation)
        .add(center)
      // Correct perspective at near-frontal angles so a depth correction
      // doesn't slide the cuff away from its tracked pixel.
      const ratio = corrected.z / Math.min(-0.1, joint.z)
      const frontal = smoothstep(Math.abs(rotation.elements[10]), 0.65, 0.98)
      corrected.x = MathUtils.lerp(corrected.x, joint.x * ratio, frontal)
      corrected.y = MathUtils.lerp(corrected.y, joint.y * ratio, frontal)
      joint.copy(corrected)
      const part = this.parts[i]
      part.start = p[11 + i]
      part.axis.subVectors(joint, part.start)
      part.lengthSq = Math.max(1e-6, part.axis.lengthSq())
      part.radius = width * (i < 2 ? 0.143 : 0.12)
    }
  }

  // Project cloth samples out of the torso and the opposite sleeve.
  project(node) {
    const { section, point } = node
    if (!node.free) return
    const d = this.scratch
    if (section) {
      d.subVectors(point, this.center)
        .applyMatrix4(this.inverse)
        .divideScalar(this.width)
      const vertical = Math.max(0, d.y + 0.13, -this.height - d.y)
      const r = Math.sqrt(
        (d.x / 0.445) ** 2 + (d.z / 0.315) ** 2 + (vertical / 0.265) ** 2,
      )
      if (r < 1 && r > 0.001) {
        d.set(
          d.x / 0.445 ** 2,
          vertical ? (Math.sign(d.y + 0.13) * vertical) / 0.265 ** 2 : 0,
          d.z / 0.315 ** 2,
        )
        d.normalize().applyMatrix4(this.rotation)
        point.addScaledVector(d, (1 - r) * this.width * 0.315)
      }
    }
    for (let i = 0; i < 4; i++) {
      if (section === 1 + (i % 2)) continue
      const part = this.parts[i]
      const t = clamp(
        d.subVectors(point, part.start).dot(part.axis) / part.lengthSq,
        0,
        1,
      )
      const closest = this.nearest
        .copy(part.start)
        .addScaledVector(part.axis, t)
      d.subVectors(point, closest)
      if (d.lengthSq() < part.radius ** 2)
        point.copy(closest).add(d.setLength(part.radius))
    }
  }
}
