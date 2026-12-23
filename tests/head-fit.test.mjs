import test from "node:test"
import assert from "node:assert/strict"
import { Matrix4, Vector3 } from "three"
import { HeadFit } from "../components/virtual-try-on/head-fit.js"

function sample(fit, yaw, time, far = 1, x = 320) {
  const rotation = new Matrix4().makeRotationY(yaw)
  const points = []
  for (const [index, u, v, z] of [
    [168, 0, 0, 0],
    [10, 0, 53, -9],
    [152, 0, -128, -12],
    [33, -45, -6, -22],
    [263, 45, -6, -22],
    [127, -71.5, -19, -74],
    [356, 71.5, -19, -74],
    [234, -71.5, -35, -79],
    [454, 71.5, -35, -79],
  ]) {
    const hidden = u * yaw > 0 && Math.abs(u) > 70
    const p = new Vector3(hidden ? u * far : u, v, z).applyMatrix4(rotation)
    points[index] = { x: (x + p.x) / 640, y: 0.5 - p.y / 480, z: -p.z / 640 }
  }
  return fit.update(points, rotation.elements, 640, 480, time)
}

for (const side of [-1, 1]) {
  test(`Giro de ${side * 80}° con sien lejana inestable`, () => {
    const fit = new HeadFit()
    sample(fit, 0, 0)
    for (let i = 1; i <= 48; i++) {
      const angle = (side * Math.min(1, i / 36) * 80 * Math.PI) / 180
      sample(fit, angle, i * 33, i > 27 ? 0.45 : 1)
      assert.ok(Math.abs(fit.scale - 1000) < 24)
      const anchor = (local) =>
        local.clone().multiplyScalar(fit.scale).applyQuaternion(fit.rotation)
      const nose = new Vector3(0, -6, 9).applyAxisAngle(
        new Vector3(0, 1, 0),
        angle,
      )
      const crown = new Vector3(0, 46, -100).applyAxisAngle(
        new Vector3(0, 1, 0),
        angle,
      )
      assert.ok(anchor(fit.glasses).distanceTo(nose) < 2)
      assert.ok(anchor(fit.hat).distanceTo(crown) < 7)
    }
  })
}

test("Se vuelve a fijar al rostro tras una interrupción", () => {
  const fit = new HeadFit()
  sample(fit, 0, 0)
  assert.equal(sample(fit, 1, 600, 1, 200).position.x, -120)
})

test("Las dos orejas cubren el extremo curvado de las patillas en perfil", () => {
  for (const yaw of [-1.4, 0, 1.4]) {
    const fit = sample(new HeadFit(), yaw, 0)
    for (const [i, side] of [-1, 1].entries()) {
      const ear = fit.ears[i]
      const radii = new Vector3(0.013, 0.033, 0.033)
      const depth = (z, y) =>
        new Vector3(side * 0.07, y, z)
          .add(fit.glasses)
          .sub(ear)
          .divide(radii)
          .length()
      assert.ok(depth(-0.14, -0.013) < 1)
      assert.ok(depth(-0.12, 0.006) < 1)
      assert.ok(depth(-0.055, 0.01) > 1)
    }
  }
})
