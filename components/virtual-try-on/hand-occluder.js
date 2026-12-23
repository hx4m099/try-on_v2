import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three"

// MediaPipe hand depth is relative to the wrist, not to the face.
// Use it for finger thickness only. Visible hands close to the face
// write depth in front of both the frame and the transparent lenses.
const fingers = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
]
const thickness = [1.16, 1, 1.03, 0.96, 0.84]
const taper = [1.12, 0.98, 0.84, 0.76]
const circle = Array.from({ length: 12 }, (_, i) => [
  Math.cos((i * Math.PI) / 6),
  Math.sin((i * Math.PI) / 6),
])

// One reusable triangle buffer for two palms and 42 rounded joints.
export class HandOccluder extends Mesh {
  constructor() {
    super(
      new BufferGeometry(),
      new MeshBasicMaterial({ colorWrite: false, side: DoubleSide }),
    )
    this.positions = new Float32BufferAttribute(
      new Float32Array(2 * 360 * 3 * 3),
      3,
    )
    this.positions.setUsage(DynamicDrawUsage)
    this.geometry.setAttribute("position", this.positions)
    this.joints = Array.from({ length: 21 }, () => new Vector3())
    this.frustumCulled = false
    this.visible = false
    this.renderOrder = -10
  }

  vertex(x, y) {
    this.positions.setXYZ(this.count++, x, y, this.depth)
  }

  disk(p, r) {
    for (let i = 0; i < circle.length; i++) {
      const [x, y] = circle[i],
        [u, v] = circle[(i + 1) % circle.length]
      this.vertex(p.x, p.y)
      this.vertex(p.x + x * r, p.y + y * r)
      this.vertex(p.x + u * r, p.y + v * r)
    }
  }

  bone(a, b, ra, rb) {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    if (length < 0.1) return
    const x = (a.y - b.y) / length,
      y = (b.x - a.x) / length
    this.vertex(a.x + x * ra, a.y + y * ra)
    this.vertex(a.x - x * ra, a.y - y * ra)
    this.vertex(b.x + x * rb, b.y + y * rb)
    this.vertex(b.x + x * rb, b.y + y * rb)
    this.vertex(a.x - x * ra, a.y - y * ra)
    this.vertex(b.x - x * rb, b.y - y * rb)
  }

  addHand(hand, w, h, pose) {
    const p = this.joints
    if (hand?.length !== 21) return
    let left = Infinity,
      right = -Infinity,
      top = -Infinity,
      bottom = Infinity
    for (let i = 0; i < 21; i++) {
      const point = hand[i]
      if (!point || !Number.isFinite(point.x + point.y + point.z)) return
      const v = p[i].set((point.x - 0.5) * w, (0.5 - point.y) * h, point.z * w)
      left = Math.min(left, v.x)
      right = Math.max(right, v.x)
      top = Math.max(top, v.y)
      bottom = Math.min(bottom, v.y)
    }
    const span = pose.scale * 0.143
    const { x, y } = pose.position
    if (
      right < x - span * 1.4 ||
      left > x + span * 1.4 ||
      bottom > y + span * 1.6 ||
      top < y - span * 0.5
    )
      return
    const length = (p[0].distanceTo(p[9]) + 1.4 * p[5].distanceTo(p[17])) * 0.5
    if (length < span * 0.24) return
    const r = Math.min(length * 0.097, span * 0.17)

    // Close the palm up to the knuckles, leaving the finger gaps open.
    for (const [a, b] of [
      [1, 5],
      [5, 9],
      [9, 13],
      [13, 17],
    ]) {
      for (const i of [0, a, b]) this.vertex(p[i].x, p[i].y)
      this.bone(p[a], p[b], r, r)
    }
    this.disk(p[0], r * 2.7)
    for (const i of [1, 5, 17]) this.bone(p[0], p[i], r * 2.7, r * 1.12)
    this.bone(p[1], p[2], r * 1.6, r * 1.35)
    for (let f = 0; f < fingers.length; f++) {
      const chain = fingers[f]
      const radius = r * thickness[f]
      for (let i = 0; i < 4; i++) {
        const joint = p[chain[i]]
        this.disk(joint, radius * taper[i])
        if (i)
          this.bone(
            p[chain[i - 1]],
            joint,
            radius * taper[i - 1],
            radius * taper[i],
          )
      }
    }
  }

  update(hands, w, h, pose, camera) {
    this.count = 0
    this.depth = camera.position.z - camera.near - 1
    for (let i = 0; i < Math.min(2, hands?.length ?? 0); i++)
      this.addHand(hands[i], w, h, pose)
    this.visible = this.count > 0
    this.geometry.setDrawRange(0, this.count)
    if (this.visible) {
      this.positions.clearUpdateRanges()
      this.positions.addUpdateRange(0, this.count * 3)
      this.positions.needsUpdate = true
    }
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
