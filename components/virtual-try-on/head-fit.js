import { MathUtils, Matrix4, Quaternion, Vector3 } from "three"

const { clamp, lerp, smoothstep } = MathUtils

// MediaPipe uses video-width units for Z. Keep that depth until the anchors
// have been transformed into the local, metre-sized frame of the GLBs.
export class HeadFit {
  update(points, matrix, width, height, time) {
    const point = (i) =>
      new Vector3(
        (points[i].x - 0.5) * width,
        (0.5 - points[i].y) * height,
        -points[i].z * width,
      )
    const rotation = new Matrix4().extractRotation(
      new Matrix4().fromArray(matrix),
    )
    const q = new Quaternion().setFromRotationMatrix(rotation).normalize()
    const profile = smoothstep(Math.abs(rotation.elements[8]), 0.28, 0.82)
    const bridge = point(168)
    const forehead = point(10)
    const span =
      point(127).distanceTo(point(356)) * 0.5 +
      point(234).distanceTo(point(454)) * 0.5
    const vertical = forehead.distanceTo(point(152))
    if (!(span > 4 && vertical > 6 && Number.isFinite(q.w))) return null

    const dt = time - this.time
    const reset =
      !this.position ||
      dt > 300 ||
      dt < 0 ||
      this.width !== width ||
      this.height !== height
    this.time = time
    this.width = width
    this.height = height
    // Learn face proportions when both temples are visible. In profile the
    // projected far temple is unreliable, so favour the vertical baseline.
    if (reset) this.ratio = 0.79
    if (profile < 0.2)
      this.ratio = lerp(
        this.ratio,
        clamp(span / vertical, 0.67, 0.92),
        reset ? 1 : 0.12,
      )
    const size = lerp(span, vertical * this.ratio, profile * 0.94)
    const motion = reset
      ? 1
      : Math.max(
          q.angleTo(this.rotation) / 0.2,
          Math.hypot(bridge.x - this.position.x, bridge.y - this.position.y) /
            (size * 0.09),
        )
    const response = (ms) => (reset ? 1 : 1 - Math.exp(-clamp(dt, 4, 100) / ms))
    const follow = response(lerp(48, 9, smoothstep(motion, 0.04, 1)))
    this.rotation = reset ? q : this.rotation.slerp(q, follow)
    bridge.z = 0
    this.position = reset ? bridge : this.position.lerp(bridge, follow)
    this.scale = lerp(this.scale ?? size / 0.143, size / 0.143, response(82))

    const local = (v) =>
      v
        .sub(point(168))
        .applyQuaternion(q.clone().invert())
        .divideScalar(this.scale)
    const brow = local(forehead)
    // The band has a 98 mm inner radius. Sink its front a few mm above
    // the brows and keep the back centred on the skull during yaw.
    const band = new Vector3(
      clamp(brow.x, -0.005, 0.005),
      clamp(brow.y - 0.007, 0.038, 0.055),
      clamp(brow.z - 0.091, -0.112, -0.092),
    )
    const eyes = local(point(33).lerp(point(263), 0.5))
    const frame = new Vector3(0, clamp(eyes.y, -0.009, -0.002), 0.009)
    this.hat = reset ? band : this.hat.lerp(band, response(96))
    this.glasses = reset ? frame : this.glasses.lerp(frame, response(76))
    // Face Landmarker stops at the temples. Estimate the upper ear and
    // the part of the skull behind it from each side independently.
    this.ears ??= [new Vector3(), new Vector3()]
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1
      const temple = local(point(i === 0 ? 127 : 356))
      const ear = new Vector3(
        side * clamp(Math.abs(temple.x), .067, .073),
        clamp(temple.y, -.023, -.018),
        clamp(temple.z - .042, -.12, -.112),
      )
      this.ears[i].lerp(ear, response(110))
    }
    return this
  }
}
