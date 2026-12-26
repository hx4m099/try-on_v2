"use client"

import { useDeferredValue, useMemo, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  ArrowDownToLine,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  ListFilter,
  PackageCheck,
  RefreshCw,
  Truck,
} from "lucide-react"
import { Metric, Workspace, WorkspaceLoading } from "@/components/operations/workspace"
import { SearchBox } from "@/components/operations/controls"
import { money } from "@/components/shop/cart"
import {
  compareOrders,
  orderSorts,
  orderStates,
  searchableOrder,
  searchText,
  type Order,
  type OrderSort,
  type OrderStatus,
} from "@/lib/orders"
import { dateLabel, shortId, pieces, downloadSummary } from "./order-format"
import { OrderDetail, ItemPhoto } from "./order-detail"
import { useOrders } from "./use-orders"

const pageSize = 8
const media = "screen and (max-width: 979px)"
function subscribe(callback: () => void) {
  const query = window.matchMedia(media)
  query.addEventListener("change", callback)
  return () => query.removeEventListener("change", callback)
}
function Status({ order }: { order: Order }) {
  const label = order.source === "demo" && order.status === "Pagado" ? "Por preparar" : order.status
  return (
    <span className="order-status" data-state={order.status}>
      <i />
      {label}
    </span>
  )
}

export function OrdersWorkspace() {
  const { orders, shop, localError, localCount, error, loading, saving, notice, load, update } = useOrders()
  const [selected, pick] = useState("")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<OrderStatus | "">("")
  const [sort, setSort] = useState<OrderSort>("Más recientes")
  const [page, setPage] = useState(0)
  const compact = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(media).matches,
    () => false,
  )
  const list = useRef<HTMLDivElement>(null)
  const query = searchText(useDeferredValue(search))
  const indexed = useMemo(() => orders.map((order) => ({ order, text: searchableOrder(order) })), [orders])
  const results = useMemo(
    () =>
      indexed
        .filter(({ order, text }) => (!status || order.status === status) && text.includes(query))
        .map(({ order }) => order)
        .sort((a, b) => compareOrders(a, b, sort)),
    [indexed, status, query, sort],
  )
  const pages = Math.max(1, Math.ceil(results.length / pageSize))
  const current = Math.min(pages - 1, page)
  const rows = results.slice(current * pageSize, (current + 1) * pageSize)
  const active = rows.find((o) => o.id === selected) || (compact ? undefined : rows[0])
  const more = shop.total > shop.orders.length
  const busy = loading || !!saving
  const localOnly = localCount > 0 && !shop.orders.length
  function filter(value: OrderStatus | "") {
    setStatus(value)
    setPage(0)
    pick("")
  }
  function changePage(n: number) {
    pick("")
    setPage(n)
    if ((list.current?.getBoundingClientRect().top ?? 0) < 64) list.current?.scrollIntoView({ block: "start" })
  }
  const count = (state: OrderStatus) => orders.filter((o) => o.status === state).length
  const detail = active && (
    <OrderDetail
      key={active.id}
      order={active}
      locations={shop.locations}
      busy={busy}
      saving={saving === active.id}
      update={update}
    />
  )
  const showLoading = loading && !orders.length
  return (
    <Workspace
      id="orders"
      title="Pedidos"
      caption="Preparación, despacho y seguimiento de entregas."
      actions={
        <>
          <button className="work-button work-secondary" disabled={busy} onClick={() => load()}>
            <RefreshCw size={16} className={loading ? "order-spin" : ""} />
            Actualizar
          </button>
          <button
            className="work-button"
            disabled={!results.length || loading}
            onClick={() => downloadSummary(results)}
            title="Descargar los resultados filtrados sin datos personales"
          >
            <ArrowDownToLine size={17} />
            Exportar CSV
          </button>
        </>
      }
    >
      {error && (
        <div className="order-alert" role="alert">
          {error}{" "}
          <button onClick={() => load()} disabled={busy}>
            Reintentar
          </button>
        </div>
      )}
      {localError && (
        <p className="order-alert" role="alert">
          No se pudieron leer las simulaciones de este navegador.
        </p>
      )}
      {shop.missingLocations && (
        <p className="order-alert" role="alert">
          No se pudieron cargar todas las ubicaciones de las prendas.
        </p>
      )}
      {showLoading ? (
        <WorkspaceLoading label="Cargando pedidos" />
      ) : !orders.length ? (
        <section className="work-sheet order-start work-reveal">
          <div>
            <div className="order-illustration">
              <ClipboardList size={34} strokeWidth={1.35} />
            </div>
            <h2 className="work-title">{error ? "Sin pedidos para mostrar" : "Aún no hay pedidos"}</h2>
            <p>Simula una compra desde el catálogo para probar la preparación y el envío en este navegador.</p>
            <Link href="/productos" className="work-button">
              Ir al catálogo <ChevronRight size={16} />
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section aria-label="Filtrar pedidos por avance" className="work-metrics">
            <Metric
              label={more ? "Pedidos cargados" : "Todos los pedidos"}
              icon={ClipboardList}
              threads
              value={orders.length}
              note={
                localOnly
                  ? "Simulaciones locales"
                  : localCount
                    ? shop.orders.length + " de tienda · " + localCount + " de prueba"
                    : "Pedidos de tienda"
              }
              active={!status}
              action={() => {
                filter("")
                setSearch("")
              }}
            />
            <Metric
              label="Por preparar"
              icon={Box}
              value={count("Pagado")}
              note="Pendientes de alistar"
              action={() => filter("Pagado")}
              active={status === "Pagado"}
            />
            <Metric
              label="En preparación"
              icon={PackageCheck}
              value={count("En preparación")}
              note="Por despachar"
              action={() => filter("En preparación")}
              active={status === "En preparación"}
            />
            <Metric
              label="En camino"
              icon={Truck}
              value={count("Enviado")}
              note="Envíos en tránsito"
              action={() => filter("Enviado")}
              active={status === "Enviado"}
            />
          </section>
          <div className="orders-layout work-reveal">
            <section className="order-directory work-sheet" aria-label="Lista de pedidos" ref={list}>
              <div className="order-toolbar">
                <SearchBox
                  label="Pedido, cliente, prenda o guía"
                  value={search}
                  onChange={(v) => {
                    setSearch(v)
                    setPage(0)
                    pick("")
                  }}
                />
                <label className="order-filter">
                  <ListFilter size={15} />
                  <select
                    value={status}
                    aria-label="Estado"
                    onChange={(e) => filter(e.target.value as OrderStatus | "")}
                  >
                    <option value="">Todos los estados</option>
                    {orderStates.map((s) => (
                      <option key={s} value={s}>
                        {s === "Pagado" ? "Por preparar" : s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
              </div>
              <div className="order-meta">
                <span aria-live="polite">
                  {results.length === 1 ? "1 pedido" : results.length + " pedidos"}
                </span>
                <label>
                  <select
                    aria-label="Ordenar pedidos"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as OrderSort)
                      changePage(0)
                    }}
                  >
                    {orderSorts.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              {rows.length ? (
                <ul className="order-list">
                  {rows.map((order) => {
                    const chosen = active?.id === order.id
                    const units = pieces(order)
                    return (
                      <li key={order.id} data-selected={chosen}>
                        <button
                          className="order-row"
                          aria-pressed={compact ? undefined : chosen}
                          aria-expanded={compact ? chosen : undefined}
                          aria-controls={chosen ? "order-detail" : undefined}
                          onClick={(e) => {
                            const button = e.currentTarget
                            pick(compact && chosen ? "" : order.id)
                            if (compact) requestAnimationFrame(() => button.scrollIntoView({ block: "start" }))
                          }}
                        >
                          {order.items[0] ? (
                            <ItemPhoto item={order.items[0]} />
                          ) : (
                            <span className="work-thumb">
                              <Box />
                            </span>
                          )}
                          <span className="order-identity">
                            <strong>
                              {order.contact?.name ||
                                (order.source === "demo" ? "Compra simulada" : shortId(order))}
                            </strong>
                            <small>
                              {order.contact?.name || order.source === "demo" ? shortId(order) + " · " : ""}
                              {dateLabel(order)}
                            </small>
                          </span>
                          <Status order={order} />
                          <span className="order-amount">
                            <strong>{money(order.total)}</strong>
                            <small>{units === 1 ? "1 unidad" : units + " unidades"}</small>
                          </span>
                          <ChevronRight size={16} aria-hidden />
                        </button>
                        {compact && chosen && <div id="order-detail">{detail}</div>}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="work-empty">
                  <ClipboardList size={30} aria-hidden />
                  <p>No hay coincidencias{more ? " en los pedidos cargados" : ""}.</p>
                  <button
                    onClick={() => {
                      setSearch("")
                      filter("")
                    }}
                  >
                    Quitar filtros
                  </button>
                </div>
              )}
              {pages > 1 && (
                <nav aria-label="Páginas de pedidos" className="order-pages">
                  <button
                    aria-label="Página anterior"
                    disabled={!current}
                    onClick={() => changePage(current - 1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    {current + 1} de {pages}
                  </span>
                  <button
                    aria-label="Página siguiente"
                    disabled={current === pages - 1}
                    onClick={() => changePage(current + 1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </nav>
              )}
              {more && (
                <div className="order-more">
                  <p>
                    Los filtros y el CSV incluyen {shop.orders.length} de {shop.total} pedidos de tienda.
                  </p>
                  <button className="work-button work-secondary" disabled={busy} onClick={() => load(true)}>
                    {loading ? "Cargando…" : "Cargar más pedidos"}
                  </button>
                </div>
              )}
            </section>
            {!compact && (
              <div className="order-inspector work-sheet" id="order-detail">
                {detail ?? (
                  <div className="order-placeholder">
                    <PackageCheck size={36} strokeWidth={1.3} />
                    <h2 className="work-title">Detalle del pedido</h2>
                    <p>Selecciona un pedido para ver las prendas, la guía y el estado de entrega.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
      <div role="status" className="order-notice">
        {notice && (
          <>
            <CircleCheck size={17} />
            {notice}
          </>
        )}
      </div>
    </Workspace>
  )
}
