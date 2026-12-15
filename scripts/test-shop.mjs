import { PGlite } from "@electric-sql/pglite"
import fs from "node:fs"
import assert from "node:assert/strict"
const db = new PGlite()
await db.exec(
  "create role anon;create role authenticated;create role service_role;create table prendas(id uuid default gen_random_uuid(),sku text unique,nombre text,valor_unitario numeric, metadata jsonb,estado text);create table inventario_items(id uuid primary key default gen_random_uuid(),prenda_id uuid,cantidad int);",
)
await db.exec(fs.readFileSync("DataBase/supabase/07_shop.sql", "utf8"))
await db.exec(
  "insert into prendas(sku,nombre,valor_unitario,estado) values('B','Blazer',289900,'disponible');insert into inventario_items(prenda_id,cantidad) select id,2 from prendas;insert into shop_variants select 'M','B','M','Negro','#000000',2,0,id from inventario_items;insert into shop_codes values('TEST',10,now()+interval '1 day')",
)
const reserve = async () =>
  (
    await db.query(
      `select shop_quote('[{"sku":"M","qty":2,"price":1}]','TEST',false,null,'{}') q`,
    )
  ).rows[0].q
const q = await reserve()
assert.equal(q.total, 533820)
await assert.rejects(reserve, /stock/)
const pay = async (cents, ok = true, id = q.id) =>
  (await db.query("select shop_settle($1,$2,$3,$4) ok", [id, id, cents, ok]))
    .rows[0].ok
await assert.rejects(pay(1), /amount/)
assert.equal(await pay(q.total * 100, false), true)
const second = await reserve()
assert.equal(await pay(second.total * 100, true, second.id), true)
assert.equal(await pay(second.total * 100, true, second.id), false)
assert.equal(
  (await db.query("select cantidad from inventario_items")).rows[0].cantidad,
  0,
)
console.log("Postgres OK")
