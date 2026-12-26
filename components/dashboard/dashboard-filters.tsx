"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { addDays, format, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { type DateRange } from "react-day-picker"
import { CalendarIcon, FileDown, FileSpreadsheet, RotateCcw, SlidersHorizontal } from "lucide-react"

import { type DashboardAvailableFilters, type DashboardFiltersState } from "@/lib/types/analytics"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type DashboardFiltersProps = {
  filters: DashboardFiltersState
  availableFilters: DashboardAvailableFilters
}

const formatRangeLabel = (range: DateRange | undefined) => {
  if (!range?.from || !range?.to) return "Selecciona rango"
  const sameMonth = format(range.from, "MMM", { locale: es }) === format(range.to, "MMM", { locale: es })
  const fromLabel = format(range.from, sameMonth ? "dd" : "dd MMM", { locale: es })
  const toLabel = format(range.to, "dd MMM", { locale: es })
  return `${fromLabel} – ${toLabel}`
}

const toQueryDate = (date: Date) => format(date, "yyyy-MM-dd")

export function DashboardFilters({ filters, availableFilters }: DashboardFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [range, setRange] = useState<DateRange>()
  const [open, setOpen] = useState(false)
  const [optimisticFilters, setOptimisticFilters] = useState(filters)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    setOptimisticFilters(filters)
    setRange(undefined)
  }, [filters])

  const fromDate = useMemo(() => parseISO(optimisticFilters.from.slice(0, 10)), [optimisticFilters.from])
  const toDate = useMemo(() => parseISO(optimisticFilters.to.slice(0, 10)), [optimisticFilters.to])

  const selectedRange = useMemo<DateRange>(() => ({ from: fromDate, to: toDate }), [fromDate, toDate])

  const exportQuery = useMemo(() => {
    const query = new URLSearchParams()
    query.set("from", toQueryDate(fromDate))
    query.set("to", toQueryDate(toDate))
    if (optimisticFilters.categoryId) query.set("categoryId", optimisticFilters.categoryId)
    if (optimisticFilters.location) query.set("location", optimisticFilters.location)
    if (optimisticFilters.stockStatus && optimisticFilters.stockStatus !== "all") {
      query.set("stockStatus", optimisticFilters.stockStatus)
    }
    return query
  }, [
    optimisticFilters.categoryId,
    optimisticFilters.location,
    optimisticFilters.stockStatus,
    fromDate,
    toDate,
  ])

  const normalizeStatePatch = (patch: Record<string, string | null | undefined>) => {
    const next: Partial<DashboardFiltersState> = {}
    Object.entries(patch).forEach(([key, value]) => {
      if (key === "from" || key === "to") {
        if (typeof value === "string") {
          next[key] = value
        }
        return
      }

      if (key === "categoryId" || key === "location") {
        next[key] = !value || value === "all" ? null : value
        return
      }

      if (key === "stockStatus") {
        next.stockStatus = value === "warning" || value === "critical" ? value : "all"
      }
    })
    return next
  }

  const applyFilters = (patch: Record<string, string | null | undefined>) => {
    const params = new URLSearchParams(searchParams.toString())

    Object.entries(patch).forEach(([key, value]) => {
      if (!value || value === "all") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })

    setOptimisticFilters((prev) => ({
      ...prev,
      ...normalizeStatePatch(patch),
    }))

    const queryString = params.toString()
    startTransition(() => {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false })
    })
  }

  const handleRangeSelect = (range: DateRange | undefined) => {
    setRange(range)
    if (!range?.from || !range?.to) return
    applyFilters({ from: toQueryDate(range.from), to: toQueryDate(range.to) })
    setOpen(false)
  }

  const handleFastRange = (days: number) => {
    const end = new Date()
    const start = addDays(end, -days)
    applyFilters({ from: toQueryDate(start), to: toQueryDate(end) })
  }

  const resetFilters = () => {
    const end = new Date()
    const start = addDays(end, -29)
    applyFilters({
      from: toQueryDate(start),
      to: toQueryDate(end),
      categoryId: null,
      location: null,
      stockStatus: "all",
    })
  }

  const pdfHref = useMemo(() => {
    const query = new URLSearchParams(exportQuery)
    query.set("format", "pdf")
    return `/api/dashboard/export?${query.toString()}`
  }, [exportQuery])

  const excelHref = useMemo(() => {
    const query = new URLSearchParams(exportQuery)
    query.set("format", "excel")
    return `/api/dashboard/export?${query.toString()}`
  }, [exportQuery])

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="work-button work-secondary" aria-label="Filtros del dashboard">
          <SlidersHorizontal size={16} />
          {isPending ? "Filtrando…" : "Filtros"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="dash-filters" align="end" collisionPadding={12} data-lenis-prevent>
        <div className="work-row">
          <strong>Filtros</strong>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw />
            Limpiar
          </Button>
        </div>
        <div className="flex gap-2">
          {[7, 30].map((n) => (
            <Button key={n} className="flex-1" variant="outline" onClick={() => handleFastRange(n - 1)}>
              Últimos {n} días
            </Button>
          ))}
        </div>
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            setRange(undefined)
          }}
        >
          <PopoverTrigger asChild>
            <Button variant="outline" aria-label={"Cambiar periodo, " + formatRangeLabel(selectedRange)}>
              <CalendarIcon />
              {formatRangeLabel(selectedRange)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-3" collisionPadding={12}>
            <Calendar
              autoFocus
              mode="range"
              locale={es}
              defaultMonth={fromDate}
              selected={range ?? selectedRange}
              resetOnSelect
              onSelect={handleRangeSelect}
              numberOfMonths={1}
            />
          </PopoverContent>
        </Popover>
        <Select
          value={optimisticFilters.categoryId ?? "all"}
          onValueChange={(value) => applyFilters({ categoryId: value === "all" ? null : value })}
          disabled={isPending}
        >
          <SelectTrigger aria-label="Categoría" className="w-full">
            <SelectValue placeholder="Todas las categorías" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {availableFilters.categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={optimisticFilters.location ?? "all"}
          onValueChange={(value) => applyFilters({ location: value === "all" ? null : value })}
          disabled={isPending}
        >
          <SelectTrigger aria-label="Ubicación" className="w-full">
            <SelectValue placeholder="Todas las ubicaciones" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las ubicaciones</SelectItem>
            {availableFilters.locations.map((location) => (
              <SelectItem key={location} value={location}>
                {location}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex flex-col gap-2">
          <span className="text-sm">Alertas de stock</span>
          <ToggleGroup
            type="single"
            value={optimisticFilters.stockStatus ?? "all"}
            onValueChange={(value) => {
              if (!value) return
              applyFilters({ stockStatus: value })
            }}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="all" className="flex-1 px-3">
              Todos
            </ToggleGroupItem>
            <ToggleGroupItem value="warning" className="flex-1 px-3">
              Atención
            </ToggleGroupItem>
            <ToggleGroupItem value="critical" className="flex-1 px-3">
              Crítico
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-sm">Descargar</span>
          <a className="flex items-center gap-1" href={pdfHref}>
            <FileDown size={16} /> PDF
          </a>
          <a className="flex items-center gap-1" href={excelHref}>
            <FileSpreadsheet size={16} /> Excel
          </a>
        </div>
      </PopoverContent>
    </Popover>
  )
}
