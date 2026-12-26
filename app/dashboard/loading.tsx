import { Workspace, WorkspaceLoading } from "@/components/operations/workspace"

export default function DashboardLoading() {
  return (
    <Workspace title="Dashboard" caption="Actualizando indicadores…">
      <WorkspaceLoading label="Cargando dashboard" />
    </Workspace>
  )
}
