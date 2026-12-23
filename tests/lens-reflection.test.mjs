import test from "node:test"
import assert from "node:assert/strict"
import {
  backgroundStrips,
  LensReflection,
} from "../components/virtual-try-on/lens-reflection.js"

function face(x = 0.5, span = 0.3, turn = 0) {
  const pts = []
  pts[10] = { x, y: 0.2 }
  pts[152] = { x, y: 0.74 }
  pts[168] = { x: x + turn, y: 0.45 }
  pts[234] = { x: x - span / 2, y: 0.55 }
  pts[454] = { x: x + span / 2, y: 0.55 }
  return pts
}

test("Excluye cara y parte posterior de la cabeza en los dos perfiles", () => {
  const [left, right] = backgroundStrips(face(), 1000, 600)
  assert.equal(left.weight, 1)
  assert.equal(right.weight, 1)
  assert.ok(left.width < 350 && right.x > 650)
  assert.ok(
    backgroundStrips(face(0.5, 0.3, 0.14), 1000, 600)[0].width < left.width,
  )
  assert.ok(backgroundStrips(face(0.5, 0.3, -0.14), 1000, 600)[1].x > right.x)
})

test("Un lateral sin fondo no cancela el otro", () => {
  const [left, right] = backgroundStrips(face(0.17), 1000, 600)
  assert.equal(left.weight, 0)
  assert.equal(right.weight, 1)
})

test("Primer plano o fotograma ausente vuelve al entorno de estudio", () => {
  const probe = new LensReflection()
  probe.coverage.value.set(1, 1)
  probe.update({ width: 480, height: 640 }, face(0.5, 0.88), 100)
  assert.deepEqual(probe.coverage.value.toArray(), [0, 0])
  probe.update(null, [], 102)
  assert.equal(probe.map.value, null)
  assert.equal(probe.last, -Infinity)
})

test("Reutiliza la textura, limita el muestreo y libera el lienzo", (t) => {
  const draws = []
  const canvas = {
    getContext: () => ({
      canvas,
      drawImage: (...args) => draws.push(args),
      clearRect() {},
    }),
  }
  globalThis.document = { createElement: () => canvas }
  t.after(() => {
    delete globalThis.document
  })
  const probe = new LensReflection()
  const frame = { width: 640, height: 480 }
  probe.update(frame, face(), 0)
  const texture = probe.map.value
  assert.equal(draws.length, 2)
  probe.update(frame, face(), 20)
  assert.equal(draws.length, 2)
  probe.update(frame, face(), 80)
  assert.equal(draws.length, 4)
  assert.equal(texture, probe.map.value)
  let released = false
  texture.addEventListener("dispose", () => {
    released = true
  })
  probe.clear()
  assert.ok(released)
  assert.equal(canvas.width, 0)
  assert.equal(probe.map.value, null)
})
