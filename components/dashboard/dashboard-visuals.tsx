"use client"

import { useEffect, useRef, useState, useMemo, type ReactNode } from "react"
import { useInView } from "framer-motion"
import { CalendarDays } from "lucide-react"
import { InventoryFlowChart } from "./inventory-flow-chart"
import { TryOnTrendChart } from "./tryon-trend-chart"
import { DemandTrendChart } from "./demand-trend-chart"
import type { DemandTrendPoint, InventoryFlowPoint, TryOnTrendPoint } from "@/lib/types/analytics"

const day = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" })
const month = new Intl.DateTimeFormat("es-CO", { month: "short", year: "2-digit", timeZone: "UTC" })

function group(data: DemandTrendPoint[], interval: string) {
  const result = new Map<string, { label: string; views: number; tryons: number }>()
  for (const point of data) {
    const date = new Date(point.date)
    const year = date.getUTCFullYear()
    const label =
      interval === "Día"
        ? day.format(date)
        : interval === "Mes"
          ? month.format(date)
          : interval === "Trimestre"
            ? `T${Math.floor(date.getUTCMonth() / 3) + 1} · ${year}`
            : String(year)
    const key = interval === "Día" ? point.date : label
    const value = result.get(key) ?? { label, views: 0, tryons: 0 }
    value.views += point.views
    value.tryons += point.tryons
    result.set(key, value)
  }
  return [...result.values()]
}

// Montamos las gráficas inferiores al aproximarse. El espacio queda reservado desde el inicio.
function Plot({ children, empty }: { children: ReactNode; empty: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const ready = useInView(ref, { once: true, margin: "300px" })
  return (
    <div ref={ref} className="dash-plot">
      {empty ? (
        <p className="work-empty">Sin actividad registrada en este período.</p>
      ) : ready ? (
        children
      ) : null}
    </div>
  )
}
export function Flow({ data }: { data: InventoryFlowPoint[] }) {
  return (
    <Plot empty={!data.some((d) => d.inbound || d.outbound)}>
      <InventoryFlowChart data={data} />
    </Plot>
  )
}
export function Sessions({ data }: { data: TryOnTrendPoint[] }) {
  return (
    <Plot empty={!data.some((d) => d.sessions || d.items)}>
      <TryOnTrendChart data={data} />
    </Plot>
  )
}

export function ActivityChart({ data }: { data: DemandTrendPoint[] }) {
  const [interval, setIntervalLabel] = useState("Día")
  const [series, setSeries] = useState("")
  const grouped = useMemo(() => group(data, interval), [data, interval])
  useEffect(() => {
    // Al volver de un enlace antiguo, el navegador pudo buscar el ancla antes de validar la sesión.
    const target = document.getElementById(location.hash.slice(1))
    if (target?.closest(".dash-body")) target.scrollIntoView()
  }, [])
  return (
    <section className="work-sheet" id="analytics">
      <div className="work-row" id="demanda">
        <h2 className="work-title">Actividad del catálogo</h2>
        <label className="dash-period">
          <CalendarDays size={15} />
          <select
            aria-label="Agrupar actividad por"
            value={interval}
            onChange={(e) => setIntervalLabel(e.target.value)}
          >
            {["Día", "Mes", "Trimestre", "Año"].map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="dash-legend" aria-label="Series visibles">
        {(["views", "tryons"] as const).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={series !== key}
            onClick={() => setSeries((s) => (s === key ? "" : key))}
          >
            {key === "views" ? "Vistas" : "Pruebas"}{" "}
            <b>{data.reduce((n, d) => n + d[key], 0).toLocaleString("es-CO")}</b>
          </button>
        ))}
      </div>
      <Plot empty={!data.some((d) => d.views || d.tryons)}>
        <DemandTrendChart data={grouped} hidden={series} />
      </Plot>
    </section>
  )
}
