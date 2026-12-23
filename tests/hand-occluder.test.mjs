import test from "node:test"
import assert from "node:assert/strict"
import { OrthographicCamera, Raycaster, Vector3 } from "three"
import { HandOccluder } from "../components/virtual-try-on/hand-occluder.js"

const camera = new OrthographicCamera(-320, 320, 240, -240, 0.01, 4000)
camera.position.z = 2000
const pose = { position: new Vector3(), scale: 1000 }
function hand(dx = 0) {
  const positions = [
    [0, -90],
    [-34, -68],
    [-51, -49],
    [-60, -30],
    [-74, -18],
  ]
  for (const x of [-30, -10, 10, 30]) {
    positions.push([x, 0], [x * 1.4, 40], [x * 1.6, 62], [x * 1.8, 82])
  }
  return positions.map(([x, y]) => ({
    x: 0.5 + (x + dx) / 640,
    y: 0.5 - y / 480,
    z: 0,
  }))
}
function covered(mesh, x, y) {
  const ray = new Raycaster(new Vector3(x, y, 2000), new Vector3(0, 0, -1))
  return ray.intersectObject(mesh).length > 0
}

test("La palma y los dedos ocultan la montura sin cerrar los huecos", () => {
  const mask = new HandOccluder()
  mask.update([hand()], 640, 480, pose, camera)
  assert.ok(mask.visible)
  assert.ok(mask.material.depthWrite && !mask.material.colorWrite)
  assert.ok(covered(mask, 0, -50))
  assert.ok(covered(mask, -18, 82))
  assert.ok(covered(mask, -74, -18))
  assert.ok(!covered(mask, 0, 62))
  assert.ok(!covered(mask, 95, 60))
  mask.dispose()
})

test("Permite tocar ambas patillas y limpia la máscara al retirar las manos", () => {
  const mask = new HandOccluder()
  mask.update([hand(-80), hand(80)], 640, 480, pose, camera)
  assert.ok(covered(mask, -80, -50))
  assert.ok(covered(mask, 80, -50))
  assert.ok(mask.count <= mask.positions.count)
  mask.update([], 640, 480, pose, camera)
  assert.ok(!mask.visible)
  assert.equal(mask.geometry.drawRange.count, 0)
  mask.dispose()
})

test("Ignora manos lejanas o datos incompletos", () => {
  const mask = new HandOccluder()
  const broken = hand()
  broken[2].x = NaN
  for (const points of [hand(310), broken, hand().slice(0, 18), undefined]) {
    mask.update([points], 640, 480, pose, camera)
    assert.ok(!mask.visible)
  }
  mask.dispose()
})
