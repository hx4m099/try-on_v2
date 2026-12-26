import type { LucideIcon } from "lucide-react"
import { Banknote, Boxes, Eye } from "lucide-react"
import { ensureAdmin } from "@/lib/auth/session"
import { redirect } from "next/navigation"

import type { DashboardExportData } from "@/components/dashboard/dashboard-export-sheet"
import type { DashboardFiltersInput, DemandTrendPoint, InventoryFlowPoint, ProductTrafficItem, TryOnTrendPoint } from "@/lib/types/analytics"
import { getDashboardOverview, getReportsOverview } from "@/lib/services/analytics.server"

const COMMON_TIMEZONE: Intl.DateTimeFormatOptions["timeZone"] = "America/Bogota"

export type DashboardPageSearchParams = Record<string, string | string[] | undefined>

export type DashboardPageProps = {
  searchParams?: DashboardPageSearchParams | Promise<DashboardPageSearchParams>
}

export const formatNumber = (value: number) => new Intl.NumberFormat("es-CO").format(value)

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value)

export const formatPercentage = (value: number) => `${Number.isFinite(value) ? value.toFixed(1) : "0.0"}%`

export const formatDelta = (value: number) => {
  if (!Number.isFinite(value)) return "0.00%"
  const sign = value >= 0 ? "+" : ""
  return `${sign}${value.toFixed(2)}%`
}

export const formatDuration = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—"
  const minutes = Math.floor(seconds / 60)
  const remaining = Math.round(seconds % 60)
  return `${minutes}:${remaining.toString().padStart(2, "0")}`
}

export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: COMMON_TIMEZONE,
  }).format(new Date(value))

export const formatShortDate = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date)
}

export const formatDateRange = (from: string, to: string) => {
  const start = new Date(from)
  const end = new Date(to)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—"

  const formatter = new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  return `${formatter.format(start)} - ${formatter.format(end)}`
}

const toSingleValue = (value?: string | string[]): string | undefined => {
  if (Array.isArray(value)) {
    return value[0]
  }
  return value ?? undefined
}

export const parseFiltersFromSearchParams = (searchParams?: DashboardPageSearchParams): DashboardFiltersInput => {
  if (!searchParams) return {}

  const filters: DashboardFiltersInput = {}
  const from = toSingleValue(searchParams.from)
  const to = toSingleValue(searchParams.to)
  const categoryId = toSingleValue(searchParams.categoryId)
  const location = toSingleValue(searchParams.location)
  const stockStatus = toSingleValue(searchParams.stockStatus)

  if (from) filters.from = from
  if (to) filters.to = to
  if (categoryId) filters.categoryId = categoryId
  if (location) filters.location = location
  if (stockStatus === "all" || stockStatus === "warning" || stockStatus === "critical") {
    filters.stockStatus = stockStatus
  }

  return filters
}

export type OverviewCardDefinition = {
  id: "inventory-value" | "available-units" | "tryon"
  label: string
  value: string
  helper: string
  delta: string
  deltaValue: number
  icon: LucideIcon
  accent: string
}

export type DashboardContext = {
  filters: DashboardFiltersInput
  overview: Awaited<ReturnType<typeof getDashboardOverview>>
  reportsOverview: Awaited<ReturnType<typeof getReportsOverview>>
  overviewCards: readonly OverviewCardDefinition[]
  quickTryOnStats: { id: string; label: string; value: string }[]
  demandTrendData: DemandTrendPoint[]
  productTrafficData: ProductTrafficItem[]
  tryOnSummary: Awaited<ReturnType<typeof getDashboardOverview>>["tryOn"]["summary"]
  hasInventoryFlow: boolean
  inventoryFlowData: InventoryFlowPoint[]
  inboundTotal: number
  outboundTotal: number
  conversionRate: number
  conversionRateLabel: string
  tryOnTrendData: TryOnTrendPoint[]
  stockHealth: number
  trafficTotal: number
  criticalAlerts: number
  categoriesPreview: Awaited<ReturnType<typeof getDashboardOverview>>["categories"]
  inventoryStatusSummary: { label: string; value: number }[]
  locationDistribution: {
    label: string
    units: number
    percent: number
    formattedUnits: string
    productCount: number
    formattedProducts: string
  }[]
  locationAlerts: {
    label: string
    low: number
    critical: number
  }[]
  stockHighlight?: {
    product: string
    sku?: string
    status: string
    stock: string
    minimum: string
    location?: string
  }
  totalLocationValue: number
  activeLocations: number
  totalLocationUnits: number
  movementsPreview: Awaited<ReturnType<typeof getDashboardOverview>>["inventory"]["movements"]
  reportsPreview: Awaited<ReturnType<typeof getReportsOverview>>["recentReports"]
  exportData: DashboardExportData
  activeCategory: string | null
  activeLocation: string | null
  statusLabel: string | null
  periodLabel: string
  updatedLabel: string
}

export const loadDashboardContext = async (
  searchParams?: DashboardPageSearchParams | Promise<DashboardPageSearchParams>,
): Promise<DashboardContext> => {
  // El layout y la página se pueden ejecutar en paralelo. Autorizar antes de leer las métricas.
  const { user } = await ensureAdmin()
  if (!user || user.role !== "admin") redirect("/")
  const resolvedSearchParams = await Promise.resolve(searchParams ?? {})
  const filters = parseFiltersFromSearchParams(resolvedSearchParams)

  const [overview, reportsOverview] = await Promise.all([
    getDashboardOverview(filters),
    getReportsOverview(),
  ]).catch((error) => {
    const message = error instanceof Error ? error.message : ""
    if (message === "No autorizado" || message === "Permisos insuficientes") {
      redirect("/")
    }
    throw error
  })

  const hasInventoryFlow = overview.inventoryFlow.some(point => point.inbound || point.outbound)

  const inventoryFlowData = overview.inventoryFlow
  const tryOnTrendData = overview.tryOn.trend
  const demandTrendData = overview.demandTrend
  const productTrafficData = overview.productTraffic

  const trafficTotal = productTrafficData.reduce((total, item) => total + item.count, 0)
  const totalViews = productTrafficData.find((item) => item.type === "view")?.count ?? 0
  const totalTryOns = productTrafficData.find((item) => item.type === "tryon")?.count ?? 0
  const conversionRate = totalViews > 0 ? (totalTryOns / totalViews) * 100 : 0
  const conversionRateLabel = formatPercentage(conversionRate)

  const stockHealth = overview.metrics.totalProducts > 0
    ? Math.max(0, Math.min(100, Math.round(((overview.metrics.totalProducts - overview.metrics.lowStockProducts) / overview.metrics.totalProducts) * 100)))
    : 100

  const inboundTotal = inventoryFlowData.reduce((acc, point) => acc + point.inbound, 0)
  const outboundTotal = inventoryFlowData.reduce((acc, point) => acc + point.outbound, 0)
  const turnoverRate = overview.metrics.totalStockUnits > 0 ? (outboundTotal / overview.metrics.totalStockUnits) * 100 : 0
  const stockChangeRate = overview.metrics.totalStockUnits > 0 ? ((inboundTotal - outboundTotal) / overview.metrics.totalStockUnits) * 100 : 0
  const criticalAlerts = overview.inventory.lowStock.filter((item) => item.status === "critical").length
  const categoriesPreview = overview.categories.slice(0, 5)
  const tryOnSummary = overview.tryOn.summary
  const reportsPreview = reportsOverview.recentReports.slice(0, 4)

  const locationSummaries = overview.locations ?? []
  const activeLocations = locationSummaries.length
  const totalLocationUnits = locationSummaries.reduce((acc, item) => acc + item.totalUnits, 0)
  const totalLocationValue = locationSummaries.reduce((acc, item) => acc + item.inventoryValue, 0)
  const locationDistribution = locationSummaries.map((summary) => ({
    label: summary.location,
    units: summary.totalUnits,
    percent: totalLocationUnits > 0 ? Math.round((summary.totalUnits / totalLocationUnits) * 100) : 0,
    formattedUnits: formatNumber(summary.totalUnits),
    productCount: summary.productCount,
    formattedProducts: formatNumber(summary.productCount),
  }))
  const locationAlerts = locationSummaries
    .map((summary) => ({
      label: summary.location,
      low: summary.lowStockCount,
      critical: summary.criticalCount,
    }))
    .filter((item) => item.low > 0 || item.critical > 0)
  const maxAlertTotal = locationAlerts.reduce((acc, item) => Math.max(acc, item.low + item.critical), 0) || 1

  const overviewCards: OverviewCardDefinition[] = [
    {
      id: "inventory-value",
      label: "Valor inventario",
      value: formatCurrency(overview.metrics.totalInventoryValue),
      helper: "Rotación del período",
      delta: formatDelta(turnoverRate),
      deltaValue: turnoverRate,
      icon: Banknote,
      accent: "from-primary to-primary",
    },
    {
      id: "available-units",
      label: "Unidades disponibles",
      value: formatNumber(overview.metrics.totalStockUnits),
      helper: "Balance entradas vs salidas",
      delta: formatDelta(stockChangeRate),
      deltaValue: stockChangeRate,
      icon: Boxes,
      accent: "from-primary to-primary",
    },
    {
      id: "tryon",
      label: "Probador virtual",
      value: formatNumber(totalTryOns),
      helper: `Sesiones ${formatNumber(tryOnSummary.sessions)}`,
      delta: formatPercentage(conversionRate),
      deltaValue: conversionRate,
      icon: Eye,
      accent: "from-primary to-primary",
    },
  ]

  const quickTryOnStats = [
    { id: "sessions", label: "Sesiones", value: formatNumber(tryOnSummary.sessions) },
    { id: "items", label: "Prendas probadas", value: formatNumber(tryOnSummary.items) },
    { id: "duration", label: "Duración promedio", value: formatDuration(tryOnSummary.averageDurationSeconds) },
    { id: "unique", label: "Productos únicos", value: formatNumber(tryOnSummary.uniqueProducts) },
  ]

  const exportBadges: string[] = []
  const activeCategory = overview.context.filters.categoryId
    ? overview.context.availableFilters.categories.find((category) => category.id === overview.context.filters.categoryId)?.nombre ?? "Categoría filtrada"
    : null
  const activeLocation = overview.context.filters.location
  const statusLabel = overview.context.filters.stockStatus !== "all"
    ? overview.context.filters.stockStatus === "critical"
      ? "Alertas críticas"
      : "Alertas en seguimiento"
    : null

  if (activeCategory) exportBadges.push(`Categoría ${activeCategory}`)
  if (activeLocation) exportBadges.push(`Ubicación ${activeLocation}`)
  if (statusLabel) exportBadges.push(statusLabel)

  const toSparkline = (values: number[]) => {
    const trimmed = values.slice(-8)
    return trimmed.length > 1 ? trimmed : undefined
  }

  const sparklineMap: Record<string, number[] | undefined> = {
    "inventory-value": toSparkline(inventoryFlowData.map((point) => point.inbound)),
    "available-units": toSparkline(inventoryFlowData.map((point) => point.inbound + point.outbound)),
    tryon: toSparkline(tryOnTrendData.map((point) => point.sessions)),
  }

  const cardSourceMap: Record<string, string> = {
    "inventory-value": "Inventario",
    "available-units": "Almacén",
    tryon: "TryOn",
  }

  const cardProgressMap: Record<string, number> = {
    "inventory-value": Math.min(100, Math.max(0, Math.round(turnoverRate))),
    "available-units": Math.round(stockHealth),
    tryon: Math.min(100, Math.max(0, Math.round(conversionRate))),
  }

  const inventoryFlowExport = inventoryFlowData.slice(-6).map((point) => ({
    label: formatShortDate(point.date),
    inbound: point.inbound,
    outbound: point.outbound,
  }))

  const tryOnTrendExport = tryOnTrendData.slice(-6).map((point) => ({
    label: formatShortDate(point.date),
    sessions: point.sessions,
    items: point.items,
  }))

  const demandTrendExport = demandTrendData.slice(-6).map((point) => ({
    label: formatShortDate(point.date),
    sessions: formatNumber(point.tryons),
    rawSessions: point.tryons,
  }))

  const audienceSeries = demandTrendData.slice(-6).map((point) => ({
    label: formatShortDate(point.date),
    views: point.views,
    tryons: point.tryons,
  }))

  const inventoryStatusSummary = [
    {
      label: "Disponible",
      value: Math.max(overview.metrics.totalProducts - overview.metrics.lowStockProducts, 0),
    },
    {
      label: "Atención",
      value: overview.inventory.lowStock.filter((item) => item.status === "warning").length,
    },
    {
      label: "Crítico",
      value: overview.inventory.lowStock.filter((item) => item.status === "critical").length,
    },
  ]

  const trafficExport = productTrafficData.map((item) => ({
    label: item.label,
    value: formatNumber(item.count),
    count: item.count,
  }))

  const categoryBreakdownExport = categoriesPreview.map((category) => ({
    label: category.nombre,
    value: category.productCount ?? 0,
  }))

  const movementsPreview = overview.inventory.movements.slice(0, 6)
  const movementsExport = movementsPreview.map((movement) => {
    const isInbound = movement.type.toLowerCase().includes("in")
    return {
      id: movement.id,
      description: `${movement.motive ?? movement.type} · ${movement.location ?? "Sin ubicación"}`,
      date: formatDateTime(movement.timestamp),
      quantity: `${isInbound ? "+" : "-"}${formatNumber(movement.quantity)} uds`,
      direction: (isInbound ? "in" : "out") as "in" | "out",
    }
  })

  const reportsExport = reportsPreview.map((report) => ({
    id: report.id,
    title: report.type,
    date: formatDateTime(report.createdAt),
    summary: report.summary ?? undefined,
  }))

  const stockHighlight = overview.inventory.lowStock[0]
    ? {
        product: overview.inventory.lowStock[0].productName,
        sku: overview.inventory.lowStock[0].sku ?? undefined,
        status: overview.inventory.lowStock[0].status === "critical" ? "Crítico" : "Alerta",
        stock: formatNumber(overview.inventory.lowStock[0].totalStock),
        minimum: formatNumber(overview.inventory.lowStock[0].minimumStock),
        location: overview.inventory.lowStock[0].locations[0]
          ? `${overview.inventory.lowStock[0].locations[0].location}: ${formatNumber(overview.inventory.lowStock[0].locations[0].quantity)} uds`
          : undefined,
      }
    : undefined

  const exportData: DashboardExportData = {
    title: "Operaciones de inventario",
    subtitle: "Panel ejecutivo TryOn",
    generatedLabel: formatDateTime(overview.context.generatedAt),
    periodLabel: formatDateRange(overview.context.filters.from, overview.context.filters.to),
    badges: exportBadges,
    cards: overviewCards.map((card) => ({
      id: card.id,
      label: card.label,
      value: card.value,
      helper: card.helper,
      delta: card.delta,
      deltaTrend: card.deltaValue >= 0 ? "up" : "down",
      periodLabel: "Período seleccionado",
      source: cardSourceMap[card.id],
      progress: cardProgressMap[card.id],
      sparkline: sparklineMap[card.id],
    })),
    quickStats: quickTryOnStats,
    traffic: trafficExport,
    demandTrend: demandTrendExport,
    inventoryFlow: inventoryFlowExport,
    tryOnTrend: tryOnTrendExport,
    topProducts: overview.topProducts.slice(0, 5).map((product, index) => ({
      label: `${index + 1}. ${product.productName}`,
      tryons: formatNumber(product.tryons),
      favorites: formatNumber(product.favorites),
      shares: formatNumber(product.shares),
      totalInteractions: product.views + product.tryons + product.favorites + product.shares,
    })),
    lowStock:
      overview.inventory.lowStock.length > 0
        ? overview.inventory.lowStock.slice(0, 5).map((item) => ({
            label: item.productName,
            stock: formatNumber(item.totalStock),
            minimum: formatNumber(item.minimumStock),
            status: item.status === "critical" ? "Crítico" : "Atención",
          }))
        : [
            {
              label: "Sin productos en alerta",
              stock: "-",
              minimum: "-",
              status: "OK",
            },
          ],
    audienceSeries,
    inventoryStatus: inventoryStatusSummary,
    inventoryHealthPercent: stockHealth,
    categoryBreakdown: categoryBreakdownExport,
    movements: movementsExport,
    reports: reportsExport,
    stockHighlight,
    locationOverview: {
      inventoryValue: formatCurrency(totalLocationValue),
      totalUnits: formatNumber(totalLocationUnits),
      activeLocations,
      distribution: locationDistribution.map((item) => ({
        label: item.label,
        units: item.formattedUnits,
        percent: Math.min(item.percent, 100),
        products: item.formattedProducts,
      })),
      alerts: locationSummaries.map((summary) => ({
        label: summary.location,
        low: summary.lowStockCount,
        critical: summary.criticalCount,
        budget: Math.round(((summary.lowStockCount + summary.criticalCount) / maxAlertTotal) * 100),
      })),
    },
    conversionRateLabel,
    notes: (
      <p>
        Resumen generado automáticamente a partir de {formatNumber(trafficTotal)} interacciones registradas en el periodo seleccionado.
      </p>
    ),
  }

  return {
    filters,
    overview,
    reportsOverview,
    overviewCards,
    quickTryOnStats,
    demandTrendData,
    productTrafficData,
    tryOnSummary,
    hasInventoryFlow,
    inventoryFlowData,
    inboundTotal,
    outboundTotal,
    conversionRate,
    conversionRateLabel,
    tryOnTrendData,
    stockHealth,
    trafficTotal,
    criticalAlerts,
    categoriesPreview,
    inventoryStatusSummary,
    locationDistribution,
    locationAlerts,
    stockHighlight,
    totalLocationValue,
    activeLocations,
    totalLocationUnits,
    movementsPreview,
    reportsPreview,
    exportData,
    activeCategory,
    activeLocation,
    statusLabel,
    periodLabel: formatDateRange(overview.context.filters.from, overview.context.filters.to),
    updatedLabel: formatDateTime(overview.context.generatedAt),
  }
}
