import { formatISO } from "date-fns"
import { Workspace } from "@/components/operations/workspace"
import "./dashboard.css"
import type { ReactNode } from "react"

import type { DashboardContext } from "@/app/dashboard/_data"
import { DashboardFilters } from "@/components/dashboard/dashboard-filters"
import { DashboardExportButton } from "@/components/dashboard/dashboard-export-button"

type DashboardShellProps = {
  context: DashboardContext
  children: ReactNode
}

export function DashboardShell({ context, children }: DashboardShellProps) {
  const { overview, exportData, activeCategory, activeLocation, statusLabel, periodLabel, updatedLabel } =
    context

  return (
    <Workspace
      id="dashboard-export-area"
      title="Dashboard"
      caption={<>{[periodLabel, activeCategory, activeLocation, statusLabel].filter(Boolean).join(" · ")}</>}
      actions={
        <>
          <DashboardFilters
            filters={{
              ...overview.context.filters,
              from: formatISO(new Date(overview.context.filters.from), { representation: "date" }),
              to: formatISO(new Date(overview.context.filters.to), { representation: "date" }),
            }}
            availableFilters={overview.context.availableFilters}
          />
          <DashboardExportButton exportData={exportData} />
        </>
      }
    >
      <div className="dash-body work-reveal">{children}</div>
      <p className="work-sub mt-6">Última actualización · {updatedLabel}</p>
    </Workspace>
  )
}
