import test from "node:test"
import assert from "node:assert/strict"
import { Vector3, Matrix4 } from "three"
import { BodyContacts } from "../components/virtual-try-on/contacts.js"

const origin = new Vector3(0, 0, -2)
function pose(
  angle,
  depth,
  raised = false,
  loose = false,
  contacts = new BodyContacts(),
) {
  const p = Array.from({ length: 33 }, () => new Vector3())
  const frame = new Matrix4().makeRotationY(angle)
  for (const [i, s] of [
    [0, 1],
    [1, -1],
  ]) {
    p[11 + i].set(0.19 * s, 0, 0)
    p[13 + i].set(s * 0.18, raised ? 0.22 : -0.22, 0.09)
    p[15 + i].set(
      s * (raised ? 0.26 : -0.13),
      raised ? 0.5 : -0.13,
      0.12 + s * depth,
    )
  }
  for (const v of p) v.applyMatrix4(frame).add(origin)
  const observed = p.map((v) => v.clone())
  contacts.fit(p, origin, frame, 0.38, 0.48, loose)
  const local = p.map((v) =>
    v.clone().sub(origin).applyMatrix4(frame.clone().invert()),
  )
  return { p, local, observed, contacts }
}
for (const loose of [true, false]) {
  test(
    (loose ? "Buzo" : "Blazer") +
      " · separación con brazos cruzados y de perfil",
    () => {
      for (const angle of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
        for (const side of [1, -1]) {
          const { local, p, observed } = pose(angle, 0.05 * side, false, loose)
          const a = local[13].clone().lerp(local[15], 0.58)
          const b = local[14].clone().lerp(local[16], 0.58)
          assert.ok(Math.min(a.z, b.z) > 0.175)
          assert.ok((a.z - b.z) * side > 0.08)
          if (angle === 0)
            for (const j of [13, 14, 15, 16]) {
              assert.ok(
                Math.abs(p[j].x / p[j].z - observed[j].x / observed[j].z) <
                  1e-6,
              )
            }
        }
      }
    },
  )
}
test("El ruido de profundidad no invierte la manga visible", () => {
  const c = new BodyContacts()
  for (const d of [0.05, -0.002, 0.003, -0.005]) {
    pose(0, d, false, false, c)
    assert.equal(c.order, 1)
  }
})
test("Los brazos por encima de la cabeza quedan libres del torso", () => {
  const { p, observed } = pose(0.7, 0, true)
  for (const j of [13, 14, 15, 16])
    assert.ok(p[j].distanceTo(observed[j]) < 1e-6)
})
test("Las partículas se separan del pecho y del antebrazo contrario", () => {
  const { contacts, p } = pose(0, 0.05)
  const chest = origin.clone().add(new Vector3(0, -0.16, 0.06))
  contacts.project({ free: 1, section: 1, point: chest })
  assert.ok(chest.z > origin.z + 0.11)
  const middle = p[13].clone().lerp(p[15], 0.5)
  const sample = middle.clone().add(new Vector3(0, 0, 0.01))
  contacts.project({ free: 1, section: 2, point: sample })
  assert.ok(sample.distanceTo(middle) > 0.04)
})
