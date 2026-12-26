"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"
import type { ComponentType } from "react"

import { format } from "date-fns"
import { es } from "date-fns/locale"
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts"

import { type TryOnTrendPoint } from "@/lib/types/analytics"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"

type TryOnTrendChartProps = {
  data: TryOnTrendPoint[]
}

const COLORS = {
  sessions: "var(--chart-1)",
  items: "var(--chart-2)",
}

export function TryOnTrendChart({ data }: TryOnTrendChartProps) {
  const reduced = useReducedMotion()
  const TooltipComponent = Tooltip as unknown as ComponentType<any>
  const tooltipProps: Record<string, unknown> = {}
  tooltipProps["content"] = (props: unknown) => <ChartTooltipContent {...(props as any)} />
  tooltipProps["cursor"] = { strokeDasharray: "4 4" }

  return (
    <ChartContainer
      config={{
        sessions: { label: "Sesiones", color: COLORS.sessions },
        items: { label: "Prendas probadas", color: COLORS.items },
      }}
      className="aspect-[16/9]"
    >
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(value) =>
            format(new Date(value + "T00:00:00"), "dd MMM", {
              locale: es,
            })
          }
        />
        <YAxis tickLine={false} axisLine={false} width={36} />
        <TooltipComponent {...(tooltipProps as any)} />
        <Line
          isAnimationActive={!reduced}
          animationDuration={600}
          type="monotone"
          dataKey="sessions"
          stroke={COLORS.sessions}
          strokeWidth={2}
          dot={false}
          name="Sesiones"
        />
        <Line
          isAnimationActive={!reduced}
          animationDuration={600}
          type="monotone"
          dataKey="items"
          stroke={COLORS.items}
          strokeWidth={2}
          dot={false}
          name="Prendas probadas"
        />
      </LineChart>
    </ChartContainer>
  )
}
