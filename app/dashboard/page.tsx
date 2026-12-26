import { AdminGuard } from "@/components/auth/admin-guard"
import { Manage } from "@/components/shop/manage"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import {
  ResumenSection,
  CatalogoSection,
  InventarioSection,
  OperacionesSection,
} from "@/components/dashboard/dashboard-sections"
import { loadDashboardContext, type DashboardPageProps } from "./_data"

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const context = await loadDashboardContext(searchParams)
  return (
    <AdminGuard>
      <DashboardShell context={context}>
        <ResumenSection context={context} />
        <CatalogoSection context={context} />
        <InventarioSection context={context} />
        <OperacionesSection context={context} />
        <Manage mode="dashboard" />
      </DashboardShell>
    </AdminGuard>
  )
}
