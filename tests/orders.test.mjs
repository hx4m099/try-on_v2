import test from "node:test"
import assert from "node:assert/strict"
import {
  countsAsSale,
  matchesRetry,
  orderReference,
  compareOrders,
  nextStatus,
  orderStates,
  searchableOrder,
  validDispatch,
} from "../lib/orders.ts"
import { readReceipts, saveReceipt, simulatedOrders, updateReceipt } from "../lib/academic-receipts.ts"

test("Pedidos · solo avanzan las etapas de despacho autorizadas", () => {
  const allowed = new Set([
    "Pagado|En preparación",
    "En preparación|Enviado",
    "Enviado|Entregado",
    "En preparación|En preparación",
    "Enviado|Enviado",
  ])
  for (const from of orderStates) {
    for (const to of orderStates) {
      assert.equal(validDispatch(from, to, "Guía 123"), allowed.has(from + "|" + to))
    }
  }
  assert.equal(nextStatus("Cancelado"), undefined)
  assert.equal(nextStatus("Enviado"), "Entregado")
  assert.ok(!validDispatch("En preparación", "Enviado", "  "))
  assert.ok(!validDispatch("Enviado", "Entregado", ""))
  assert.ok(!validDispatch("Enviado", "Enviado", "a".repeat(121)))
})

test("Pedidos · buscar por producto, SKU, ciudad, cliente, guía y número", () => {
  const text = searchableOrder({
    id: "DEMO-123",
    contact: { name: "María", city: "Medellín" },
    tracking: "AB-001",
    items: [{ sku: "AZUL-M", name: "Suéter de punto" }],
  })
  for (const query of ["demo-123", "maria", "medellin", "ab-001", "azul-m", "sueter"])
    assert.ok(text.includes(query))
})

test("Pedidos · orden por fecha e importe", () => {
  const before = { created: "2026-01-01T13:00:00Z", total: 500 }
  const after = { created: "2026-01-01T11:00:00-05:00", total: 200 }
  assert.ok(compareOrders(before, after, "Más recientes") > 0)
  assert.ok(compareOrders(before, after, "Más antiguos") < 0)
  assert.ok(compareOrders(before, after, "Mayor importe") < 0)
  assert.ok(compareOrders(before, after, "Menor importe") > 0)
})

test("Pedidos · los comprobantes locales se conservan y una edición obsoleta no pisa otra", (t) => {
  const memory = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor)
    else delete globalThis.localStorage
  })
  const receipt = { id: "DEMO-456", items: [], total: 165000, created: "2026-01-01T13:00:00Z" }
  saveReceipt(receipt)
  const [first] = simulatedOrders()
  assert.equal(first.contact, null)
  assert.equal(first.source, "demo")
  assert.equal(first.status, "Pagado")
  updateReceipt(first, "En preparación", "")
  assert.throws(() => updateReceipt(first, "En preparación", "otro código"))
  const [prepared] = simulatedOrders()
  updateReceipt(prepared, "Enviado", "TEST-123")
  assert.deepEqual(readReceipts(), [{ ...receipt, status: "Enviado", tracking: "TEST-123" }])
})

test("Pedidos · el número de prueba se puede buscar y se conservan los números locales", () => {
  const id = "fda77329-2708-44b0-a9dd-4d4525ac8271"
  const ref = orderReference(id, true)
  assert.equal(ref, "DEMO-FDA77329")
  assert.equal(orderReference(ref, true), ref)
  assert.ok(searchableOrder({ id, source: "demo", items: [] }).includes(ref.toLowerCase()))
})

test("Dashboard · ninguna simulación cuenta como ingreso, incluso si ya se entregó", () => {
  for (const status of orderStates) {
    assert.equal(countsAsSale({ status, source: "demo" }), false)
    assert.equal(
      countsAsSale({ status, source: "shop" }),
      !["Pendiente de pago", "Cancelado", "Reembolsado"].includes(status),
    )
  }
})

test("Checkout · un reintento debe corresponder al mismo comprador, variantes e importes", () => {
  const quote = { items: [{ sku: "PRUEBA-M", qty: 2 }], shipping: 12000, discount: 0, total: 212000 }
  assert.ok(matchesRetry(structuredClone(quote), quote))
  for (const other of [
    undefined,
    { ...quote, total: 0 },
    { ...quote, shipping: 0 },
    { ...quote, discount: 1 },
    { ...quote, items: [] },
    { ...quote, items: [{ sku: "PRUEBA-L", qty: 2 }] },
    { ...quote, items: [{ sku: "PRUEBA-M", qty: 1 }] },
  ])
    assert.equal(matchesRetry(other, quote), false)
})
