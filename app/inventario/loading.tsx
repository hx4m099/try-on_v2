import { Workspace, WorkspaceLoading } from "@/components/operations/workspace"

export default function Loading() {
  return (
    <Workspace title="Inventario" caption="Productos, variantes y existencias por bodega.">
      <WorkspaceLoading label="Cargando inventario" />
    </Workspace>
  )
}
