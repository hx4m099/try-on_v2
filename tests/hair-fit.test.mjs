import test from "node:test"
import assert from "node:assert/strict"
import { BoxGeometry, Mesh, Group, Quaternion, Vector3 } from "three"
import {
  HairFit,
  headProjection,
  hairVolume,
  prepareCrown,
  seatHat,
} from "../components/virtual-try-on/hair-fit.js"

function head() {
  return {
    width: 400,
    height: 400,
    position: new Vector3(),
    rotation: new Quaternion(),
    glasses: new Vector3(0, -0.005, 0.009),
    scale: 1000,
  }
}

function hair(width, height) {
  const bytes = new Uint8ClampedArray(400 * 400)
  for (let y = 200 - height; y < 200; y++)
    for (let x = 200 - width; x < 200 + width; x++) {
      if (y < 130 || Math.abs(x - 200) > 55) bytes[y * 400 + x] = 255
    }
  return { bytes, width: 400, height: 400 }
}

test("El volumen responde al contorno sin levantar la visera", () => {
  const projection = headProjection(head())
  const small = hairVolume(hair(70, 90), projection)
  const large = hairVolume(hair(110, 160), projection)
  assert.ok(
    large.height > small.height + 0.8 && large.width > small.width + 0.8,
  )
  const band = new Vector3(0, 0.046, -0.098)
  const front = new Vector3(0, 0, 0.098)
  const hats = [small, large].map((v) => {
    const hat = new Group()
    seatHat(hat, band, v.width, v.height)
    return hat
  })
  assert.ok(
    hats[0]
      .localToWorld(front.clone())
      .distanceTo(hats[1].localToWorld(front.clone())) < 0.001,
  )
  assert.ok(hats[1].position.y < band.y)
})

test("Sin pelo detectado no se deforma la copa", () => {
  const mask = hair(0, 0)
  assert.deepEqual(hairVolume(mask, headProjection(head())), {
    width: 0,
    height: 0,
  })
})

test("La máscara lateral se invalida al girar, caducar o perder el rostro", () => {
  const fit = new HairFit()
  const pose = head()
  fit.accept(hair(88, 130), {
    projection: headProjection(pose),
    glasses: pose.glasses,
    rotation: pose.rotation.clone(),
  })
  fit.update(null, pose, fit.updated + 20, false)
  assert.equal(fit.active.value, true)
  pose.rotation.setFromAxisAngle(new Vector3(0, 1, 0), 1.2)
  fit.update(null, pose, fit.updated + 50, false)
  assert.equal(fit.active.value, false)
  pose.rotation.identity()
  fit.update(null, pose, fit.updated + 2400, false)
  assert.equal(fit.active.value, false)
  fit.dispose()
  assert.equal(fit.mask.value, null)
})

test("El análisis se suspende cuando una mano tapa la cabeza", () => {
  const fit = new HairFit()
  fit.update({}, head(), 100, true)
  assert.equal(fit.worker, undefined)
})

test("Un cuadro lento aprovecha el último contorno si la cabeza no ha girado", () => {
  const pose = head()
  const fit = new HairFit()
  fit.accept(hair(85, 130), {
    projection: headProjection(pose),
    rotation: pose.rotation.clone(),
    glasses: pose.glasses,
  })
  fit.update(null, pose, fit.updated, false)
  fit.update(null, pose, fit.updated + 800, false)
  assert.ok(fit.active.value)
  fit.dispose()
})

test("La copa corta gana altura sin bajar el borde del sombrero", () => {
  const hat = new Mesh(new BoxGeometry(0.18, 0.12, 0.19).translate(0, 0.04, 0))
  prepareCrown(hat)
  const bounds = hat.geometry.boundingBox
  assert.ok(Math.abs(bounds.max.y - 0.112) < 1e-6)
  assert.ok(Math.abs(bounds.min.y + 0.02) < 1e-6)
  hat.geometry.dispose()
  hat.material.dispose()
})
