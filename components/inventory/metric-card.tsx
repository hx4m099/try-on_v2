import { StatValue } from "@/components/storefront/stat-value"
import { cn } from "@/lib/utils"

interface MetricCardProps {
  label: string
  value: string | number
  className?: string
}

export function MetricCard({ label, value, className }: MetricCardProps) {
  return (
    <div className={cn("operations-glass bg-card border border-border rounded-2xl px-5 py-4 shadow-sm backdrop-blur-sm", className)}>
      <p className="text-xs text-muted-foreground mb-1 font-medium">{label}</p>
      <p className="text-2xl font-bold text-foreground">{typeof value === "number" ? <StatValue value={value} /> : value}</p>
    </div>
  )
}
