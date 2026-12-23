import test from "node:test"
import assert from "node:assert/strict"
import {
  HeadLight,
  measureLight,
} from "../components/virtual-try-on/head-light.js"
import { Color, Vector3 } from "three"

function probe(fn) {
  return Uint8Array.from(
    Array.from({ length: 192 }, (_, n) => [
      ...fn(n % 16, Math.floor(n / 16)),
      255,
    ]).flat(),
  )
}

test("Luz uniforme sin dirección falsa incluso fuera del centro", () => {
  const light = measureLight(
    probe(() => [120, 120, 120]),
    { x: 0.95, y: 0.25 },
  )
  assert.ok(light.contrast < 1e-10)
  assert.equal(light.tint, 0)
})

test("Distingue la dirección, el tono y la exposición", () => {
  const warm = measureLight(
    probe((x, y) => (x < 8 && y < 6 ? [235, 210, 182] : [65, 65, 65])),
  )
  const cool = measureLight(
    probe((x, y) => (x >= 8 && y >= 6 ? [110, 130, 153] : [40, 40, 40])),
  )
  assert.ok(warm.x < 0 && warm.y > 0 && warm.tint > 0)
  assert.ok(cool.x > 0 && cool.y < 0 && cool.tint < 0)
  assert.ok(warm.exposure > cool.exposure)
})

test("Suaviza los cambios y conserva sombras acotadas en oscuridad", () => {
  const light = new HeadLight()
  const view = {
    keyLight: { color: new Color() },
    fill: { color: new Color() },
    rim: { position: new Vector3() },
    scene: { environmentRotation: new Vector3() },
    shadow: {},
  }
  light.sample(probe(() => [255, 255, 255]))
  light.update(view, 0)
  const initial = view.scene.environmentIntensity
  light.sample(probe(() => [0, 0, 0]))
  light.update(view, 33)
  const next = view.scene.environmentIntensity
  for (let t = 66; t < 1500; t += 33) light.update(view, t)
  assert.ok(
    initial > next &&
      next > view.scene.environmentIntensity &&
      view.scene.environmentIntensity > 0,
  )
  assert.ok(view.shadow.opacity > 0 && view.shadow.opacity < 0.15)
})
