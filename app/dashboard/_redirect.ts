import { redirect } from "next/navigation"
import type { DashboardPageProps } from "./_data"

export function dashboardAnchor(id: string) {
  return async function LegacyDashboard({ searchParams }: DashboardPageProps) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries((await searchParams) ?? {})) {
      if (value) params.set(key, Array.isArray(value) ? value[0] : value)
    }
    redirect(`/dashboard${params.size ? "?" + params.toString() : ""}#${id}`)
  }
}
