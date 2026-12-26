import { ArrowUpRight, Boxes, ScanLine, TriangleAlert, Wallet } from "lucide-react"
import Link from "next/link"
import { Metric } from "@/components/operations/workspace"
import { PiecePhoto } from "@/components/operations/piece-photo"
import { ActivityChart, Flow, Sessions } from "./dashboard-visuals"
import { formatCurrency, formatNumber, formatDateTime, type DashboardContext } from "@/app/dashboard/_data"

type SectionProps = {
  context: DashboardContext
}

export function ResumenSection({ context }: SectionProps) {
  const { overview, conversionRateLabel, criticalAlerts, overviewCards } = context
  const { metrics, topProducts, demandTrend } = overview
  const tested = topProducts.filter((item) => item.tryons > 0)
  const ranked = (tested.length ? tested : topProducts.filter((item) => item.views > 0)).slice(0, 4)
  return (
    <>
      <section className="work-metrics" aria-label="Indicadores">
        <Metric
          label="Valor en inventario"
          currency
          value={metrics.totalInventoryValue}
          note={context.hasInventoryFlow ? "Rotación · " + overviewCards[0].delta : "Valor total en COP"}
          icon={Wallet}
          href="#operaciones"
        />
        <Metric
          label="Unidades"
          value={metrics.totalStockUnits}
          note={
            formatNumber(metrics.totalProducts) +
            " productos" +
            (context.hasInventoryFlow ? " · " + overviewCards[1].delta + " neto" : "")
          }
          icon={Boxes}
          href="#inventario"
        />
        <Metric
          label="Pruebas virtuales"
          value={overview.productTraffic.find((entry) => entry.type === "tryon")?.count ?? 0}
          note={
            formatNumber(overview.tryOn.summary.sessions) +
            " sesiones · " +
            conversionRateLabel +
            " sobre vistas"
          }
          icon={ScanLine}
          href="#probador"
        />
        <Metric
          label="Stock bajo"
          value={metrics.lowStockProducts}
          note={criticalAlerts === 1 ? "1 alerta crítica" : formatNumber(criticalAlerts) + " alertas críticas"}
          icon={TriangleAlert}
          href="#alertas"
        />
      </section>
      <div className="dash-insights work-stagger">
        <ActivityChart data={demandTrend} />
        <section className="work-sheet">
          <div className="work-row">
            <h2 className="work-title">{tested.length ? "Más probados" : "Más vistos"}</h2>
            <a className="dash-more" aria-label="Ver análisis del catálogo" href="#catalogo">
              <ArrowUpRight size={18} />
            </a>
          </div>
          {ranked.length ? (
            <div className="dash-ranking work-stagger">
              {ranked.map((row, index) => (
                <Link href={`/productos/${row.productId}`} key={row.productId}>
                  <small>0{index + 1}</small>
                  <span className="work-thumb">
                    <PiecePhoto sku={row.sku} />
                  </span>
                  <div>
                    <strong>{row.productName}</strong>
                    <p className="work-sub">{formatNumber(row.views)} vistas</p>
                  </div>
                  {tested.length > 0 && (
                    <span>
                      <ScanLine size={15} aria-label="Pruebas" />
                      {formatNumber(row.tryons)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <p className="work-empty">Aún no hay vistas ni pruebas en este período.</p>
          )}
        </section>
      </div>
    </>
  )
}

function Distribution({ name, value, total }: { name: string; value: number; total: number }) {
  const portion = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="dash-distribution">
      <div className="work-row">
        <span>{name}</span>
        <b>
          {formatNumber(value)} <small>· {portion}%</small>
        </b>
      </div>
      <div>
        <i className="work-fill" style={{ width: Math.min(100, portion) + "%" }} />
      </div>
    </div>
  )
}

export function CatalogoSection({ context }: SectionProps) {
  const { overview, productTrafficData, trafficTotal, quickTryOnStats, tryOnTrendData } = context
  return (
    <>
      <div className="dash-insights">
        <section className="work-sheet" id="probador">
          <h2 className="work-title">Uso del probador</h2>
          <div className="dash-legend">
            <span>Sesiones</span>
            <span>Prendas probadas</span>
          </div>
          <Sessions data={tryOnTrendData} />
          <dl className="dash-stats">
            {quickTryOnStats.map((item) => (
              <div key={item.id}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Interacciones</h2>
          <p className="work-sub">{formatNumber(trafficTotal)} en el período</p>
          {productTrafficData.map((entry) => (
            <Distribution key={entry.type} name={entry.label} value={entry.count} total={trafficTotal} />
          ))}
        </section>
      </div>
      <div className="dash-insights" id="catalogo">
        <section className="work-sheet">
          <h2 className="work-title">Detalle de productos</h2>
          <p className="work-sub">Ordenados por pruebas y vistas</p>
          <div className="dash-list">
            {overview.topProducts.map((item) => (
              <div key={item.productId}>
                <Link href={`/productos/${item.productId}`}>
                  {item.productName}
                  <small>{item.sku}</small>
                </Link>
                <span>
                  {item.views} vistas · {item.tryons} pruebas{" "}
                  <small>
                    {item.favorites} favoritos · {item.shares} compartidos
                  </small>
                </span>
              </div>
            ))}
            {!overview.topProducts.length && <p className="work-sub">Sin interacciones registradas.</p>}
          </div>
        </section>
        <section className="work-sheet">
          <div className="work-row">
            <h2 className="work-title">Categorías</h2>
            <Link className="dash-more" href="/categorias" aria-label="Gestionar categorías">
              <ArrowUpRight size={18} />
            </Link>
          </div>
          {overview.categories.map((c) => (
            <Distribution
              key={c.id}
              name={c.nombre}
              value={c.productCount}
              total={overview.categories.reduce((sum, item) => sum + item.productCount, 0)}
            />
          ))}
          {!overview.categories.length && <p className="work-sub">Sin productos para este filtro.</p>}
        </section>
      </div>
    </>
  )
}

export function InventarioSection({ context }: SectionProps) {
  const {
    overview,
    inventoryFlowData,
    inboundTotal,
    outboundTotal,
    stockHealth,
    locationAlerts,
    criticalAlerts,
  } = context
  const { metrics, inventory } = overview
  return (
    <>
      <div className="dash-insights" id="inventario">
        <section className="work-sheet">
          <div className="work-row">
            <h2 className="work-title">Flujo de inventario</h2>
            <Link href="/inventario" className="dash-more" aria-label="Gestionar inventario">
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="dash-legend">
            <span>
              Entradas <b>{inboundTotal}</b>
            </span>
            <span>
              Salidas <b>{outboundTotal}</b>
            </span>
          </div>
          <Flow data={inventoryFlowData} />
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Disponibilidad</h2>
          <div
            className="dash-ring"
            style={{
              backgroundImage: `conic-gradient(var(--copper) ${metrics.totalProducts ? stockHealth : 0}%,var(--soft) 0)`,
            }}
          >
            <span>{metrics.totalProducts ? stockHealth + "%" : "—"}</span>
          </div>
          <div className="dash-list">
            <div>
              Sin alertas <b>{formatNumber(Math.max(0, metrics.totalProducts - metrics.lowStockProducts))}</b>
            </div>
            <div>
              Stock bajo <b>{formatNumber(metrics.lowStockProducts)}</b>
            </div>
          </div>
        </section>
      </div>
      <div className="dash-insights" id="alertas">
        <section className="work-sheet">
          <div className="work-row">
            <h2 className="work-title">Alertas de stock</h2>
            <span className="work-tag">{criticalAlerts} críticas</span>
          </div>
          <div className="dash-list">
            {inventory.lowStock.map((item) => (
              <div key={item.productId}>
                <div>
                  {item.productName}
                  <small>
                    {item.sku} · {item.status === "critical" ? "Crítico" : "En seguimiento"}
                  </small>
                  {item.locations.map((l) => (
                    <small key={l.id}>
                      {l.location} · {l.quantity} uds.
                    </small>
                  ))}
                </div>
                <span>
                  {item.totalStock} uds. · Mínimo {item.minimumStock}
                  <small>Diferencia {item.totalStock - item.minimumStock}</small>
                </span>
              </div>
            ))}
            {!inventory.lowStock.length && <p className="work-sub">Sin alertas para estos filtros.</p>}
          </div>
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Alertas por bodega</h2>
          <div className="dash-list">
            {locationAlerts.map((item) => (
              <div key={item.label}>
                {item.label}
                <span>
                  {item.critical} críticas<small>{item.low} en seguimiento</small>
                </span>
              </div>
            ))}
            {!locationAlerts.length && <p className="work-sub">Sin alertas por bodega.</p>}
          </div>
        </section>
      </div>
    </>
  )
}

export function OperacionesSection({ context }: SectionProps) {
  const { totalLocationValue, totalLocationUnits, locationDistribution, reportsPreview, movementsPreview } =
    context
  return (
    <>
      <div className="dash-insights" id="operaciones">
        <section className="work-sheet">
          <h2 className="work-title">Existencias por bodega</h2>
          <p className="work-sub">
            {formatCurrency(totalLocationValue)} COP · {formatNumber(totalLocationUnits)} unidades
          </p>
          {locationDistribution.map((l) => (
            <Distribution
              key={l.label}
              name={l.label + " · " + l.formattedProducts + " productos"}
              value={l.units}
              total={totalLocationUnits}
            />
          ))}
          {!locationDistribution.length && <p className="work-sub">Sin existencias registradas.</p>}
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Reportes recientes</h2>
          <div className="dash-list">
            {reportsPreview.map((report) => (
              <div key={report.id}>
                <div>
                  {report.type}
                  <small>{report.summary}</small>
                </div>
                <small>{formatDateTime(report.createdAt)}</small>
              </div>
            ))}
            {!reportsPreview.length && <p className="work-sub">Todavía no hay reportes.</p>}
          </div>
        </section>
      </div>
      <section className="work-sheet">
        <h2 className="work-title">Movimientos recientes</h2>
        <div className="dash-list">
          {movementsPreview.map((m) => (
            <div key={m.id}>
              <div>
                {m.productName ?? m.sku}
                <small>
                  {m.motive || m.type} · {m.location}
                </small>
              </div>
              <span>
                {m.type} · {formatNumber(m.quantity)} uds.<small>{formatDateTime(m.timestamp)}</small>
              </span>
            </div>
          ))}
          {!movementsPreview.length && <p className="work-sub">Sin movimientos en este período.</p>}
        </div>
      </section>
    </>
  )
}
