import test from "node:test"
import assert from "node:assert/strict"
import { Bone, Group } from "three"
import { Cloth } from "../components/virtual-try-on/cloth.js"

for (const loose of [false, true]) {
  test(
    loose ? "Buzo: caída, flexión y giro" : "Blazer: caída, flexión y giro",
    () => {
      const bones = Object.fromEntries(
        ["hip", "chest", "Larm", "Rarm", "Lforearm", "Rforearm"].map((name) => [
          name,
          new Bone(),
        ]),
      )
      const cloth = new Cloth(new Group(), loose)
      const tick = (i) => cloth.update(bones, (i * 1000) / 30, i > 70)
      for (let i = 0; i < 30; i++) tick(i)
      const hem = cloth.nodes.find((a) => !a.section && a.rest.y < -0.08)
      assert.ok(hem.point.y < hem.goal.y, "gravity")
      const folds = () =>
        Math.max(
          ...cloth.nodes.filter((a) => a.section === 1).map((a) => a.fold),
        )
      const straight = folds()
      for (let i = 30; i < 60; i++) {
        const arm = bones.Lforearm
        arm.rotation.x = (-1.5 * (i - 30)) / 30
        const pivot = arm.position.clone().set(0.23, 0.174, 0)
        arm.position
          .copy(pivot)
          .sub(pivot.clone().applyQuaternion(arm.quaternion))
        tick(i)
      }
      assert.ok(folds() > straight + 0.0003, "compression at the elbow")
      for (let i = 60; i < 120; i++) {
        for (const b of Object.values(bones)) {
          b.rotation.set(0, ((i - 60) * Math.PI) / 30, 0)
          b.position.set(0, 0, 0)
        }
        tick(i)
        assert.ok(cloth.grid.image.data.every(Number.isFinite))
        for (const a of cloth.nodes) {
          assert.ok(a.point.distanceTo(a.goal) <= 0.05 * a.free + 1e-6)
        }
      }
      assert.ok(hem.point.distanceTo(hem.goal) > 0.001, "inertia")
      cloth.reset()
      tick(200)
      assert.ok(hem.point.distanceTo(hem.goal) < 0.01, "tracking reacquired")
      cloth.dispose()
    },
  )
}
