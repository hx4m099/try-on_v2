import { createFringe, hairCrop } from "../components/virtual-try-on/fringe.js"
import { refineHair } from "../public/probador/hair-edge.mjs"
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

test("El recorte no desplaza el flequillo al girar junto al borde", () => {
  for (const yaw of [0, 0.8, -0.8]) {
    const pose = head()
    pose.position.set(160, -30, 0)
    pose.rotation.setFromAxisAngle(new Vector3(0, 1, 0), yaw)
    const full = headProjection(pose)
    const crop = hairCrop(pose, full)
    const strand = new Vector3(0.038, 0.014, 0.019)
    const video = strand.clone().applyMatrix4(full)
    const local = strand.clone().applyMatrix4(crop.projection)
    assert.ok(
      Math.abs(local.x * crop.size + crop.x - video.x * pose.width) < 1e-5,
    )
    assert.ok(
      Math.abs(local.y * crop.size + crop.y - video.y * pose.height) < 1e-5,
    )
  }
})

test("La máscara solo escribe profundidad por delante de los cristales y detrás de la visera", () => {
  const hair = new HairFit()
  const mesh = createFringe(hair, true)
  assert.ok(mesh.material.depthWrite && !mesh.material.colorWrite)
  assert.equal(mesh.material.uniforms.hairMask, hair.mask)
  const points = mesh.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    if (Math.abs(points.getX(i)) < 0.065) {
      assert.ok(points.getZ(i) > 0.012)
      assert.ok(points.getZ(i) < 0.04)
    }
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test("El borde sigue pelo claro y oscuro sin rellenar huecos ni borrar píxeles seguros", () => {
  const w = 31,
    h = 31
  const index = 15 * w + 15
  for (const hairColor of [30, 220]) {
    const confidence = new Float32Array(w * h)
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i++) {
      const hair = i % w <= 15
      confidence[i] = hair ? 1 : 0
      rgba.fill(hair ? hairColor : 250 - hairColor, 4 * i, 4 * i + 3)
    }
    confidence[index] = confidence[index + 1] = 0.5
    const refined = refineHair(confidence, rgba, w, h)
    assert.ok(refined[index] > 175 && refined[index + 1] < 80)
    assert.equal(refined[index - 3], 255)
    assert.equal(refined[index + 3], 0)
  }
})
