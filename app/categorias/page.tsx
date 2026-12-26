"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Plus, MoreVertical, Package, Pencil, Trash2, ArrowUpRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Workspace, WorkspaceLoading } from "@/components/operations/workspace"
import { Choices, SearchBox, ViewSwitch } from "@/components/operations/controls"
import { PiecePhoto } from "@/components/operations/piece-photo"
import { visibleProducts } from "@/lib/assortment"
import "./categories.css"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type Category,
} from "@/lib/services/categories"

import { CategoryDialog } from "@/components/categories/category-dialog"
import {
  CATEGORY_ICON_MAP,
  getInitialCategoryForm,
  type CategoryFormState,
  type IconValue,
} from "@/components/categories/types"
import { AdminGuard } from "@/components/auth/admin-guard"

export default function CategoriasPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [categorias, setCategorias] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formState, setFormState] = useState<CategoryFormState>(getInitialCategoryForm())
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("Todas")
  const [grid, setGrid] = useState(true)
  const [failed, setFailed] = useState(false)
  const filtered = categorias.filter(
    (c) =>
      (status === "Todas" || (status === "Activas") === (c.estado === "activa")) &&
      c.nombre
        .toLocaleLowerCase("es")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes(
          search
            .trim()
            .toLocaleLowerCase("es")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, ""),
        ),
  )

  const isEditing = useMemo(() => formState.id !== null, [formState.id])

  const loadCategories = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      const data = await listCategories()
      setCategorias(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : "No pudimos cargar las categorías"
      if (message === "No autorizado" || message === "Permisos insuficientes") {
        router.replace("/")
        return
      }
      setFailed(true)
      toast({ title: "Error", description: message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, router])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const handleOpenDialog = () => {
    setFormState(getInitialCategoryForm())
    setDialogOpen(true)
  }

  const handleEditCategory = (category: Category) => {
    setFormState({
      id: category.id,
      nombre: category.nombre,
      descripcion: category.descripcion ?? "",
      estado: category.estado,
      icon: category.icon && CATEGORY_ICON_MAP[category.icon as IconValue] ? (category.icon as IconValue) : "",
    })
    setDialogOpen(true)
  }

  const handleDialogChange = (open: boolean) => {
    setDialogOpen(open)
    if (!open) {
      setFormState(getInitialCategoryForm())
      setSaving(false)
    }
  }

  const handleSubmit = async () => {
    if (!formState.nombre.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" })
      return
    }

    setSaving(true)
    const descripcion = formState.descripcion.trim()
    const icon = formState.icon
    const payload = {
      nombre: formState.nombre,
      descripcion: descripcion.length > 0 ? descripcion : undefined,
      estado: formState.estado,
      icon: icon && icon.length > 0 ? icon : undefined,
    }

    try {
      if (isEditing && formState.id) {
        await updateCategory(formState.id, payload)
        toast({ title: "Categoría actualizada" })
      } else {
        await createCategory(payload)
        toast({ title: "Categoría creada" })
      }

      handleDialogChange(false)
      await loadCategories()
    } catch (error) {
      const message = error instanceof Error ? error.message : "No pudimos guardar la categoría"
      toast({ title: "Error", description: message, variant: "destructive" })
      setSaving(false)
    }
  }

  const handleDelete = async (category: Category) => {
    if (!confirm(`¿Eliminar la categoría "${category.nombre}"?`)) return
    try {
      await deleteCategory(category.id)
      toast({ title: "Categoría eliminada" })
      await loadCategories()
    } catch (error) {
      const message = error instanceof Error ? error.message : "No pudimos eliminar la categoría"
      toast({ title: "Error", description: message, variant: "destructive" })
    }
  }

  return (
    <AdminGuard>
      <Workspace
        title="Categorías"
        caption={
          loading || failed
            ? "Organiza tu catálogo."
            : `${categorias.length} categorías · ${categorias.reduce((sum, c) => sum + c.productCount, 0)} productos asociados`
        }
        actions={
          <Button onClick={handleOpenDialog}>
            <Plus />
            Nueva categoría
          </Button>
        }
      >
        <div className="work-tools category-tools">
          <SearchBox value={search} label="Buscar categoría" onChange={setSearch} />
          <Choices
            label="Estado"
            options={["Todas", "Activas", "Inactivas"]}
            value={status}
            change={setStatus}
          />
          <ViewSwitch grid={grid} change={setGrid} />
        </div>
        {loading ? (
          <WorkspaceLoading label="Cargando categorías" />
        ) : failed ? (
          <div className="work-sheet work-empty" role="alert">
            No se pudieron cargar las categorías.<button onClick={loadCategories}>Reintentar</button>
          </div>
        ) : !filtered.length ? (
          <div className="work-sheet work-empty" role="status">
            {categorias.length ? (
              <>
                No hay coincidencias.
                <button
                  onClick={() => {
                    setSearch("")
                    setStatus("Todas")
                  }}
                >
                  Limpiar filtros
                </button>
              </>
            ) : (
              "Crea una categoría para organizar tu catálogo."
            )}
          </div>
        ) : (
          <div className={`work-stagger category-${grid ? "tiles" : "list"}`} key={String(grid) + status}>
            {filtered.map((c) => {
              const Icon = CATEGORY_ICON_MAP[c.icon as IconValue] ?? Package
              const cover = visibleProducts.find((p) => p.category === c.nombre)
              return (
                <article key={c.id} className="category-tile">
                  <Link href={`/categorias/${c.id}`} prefetch={false}>
                    <div className="category-art">
                      {cover ? <PiecePhoto sku={cover.sku} large /> : <Icon size={48} />}
                    </div>
                    <div className="category-info">
                      <span className="work-tag" data-off={c.estado !== "activa"}>
                        {c.estado === "activa" ? "Activa" : "Inactiva"}
                      </span>
                      <h2>{c.nombre}</h2>
                      {c.descripcion && <p className="work-sub line-clamp-2">{c.descripcion}</p>}
                      <p className="category-count">
                        {c.productCount} {c.productCount === 1 ? "producto" : "productos"}{" "}
                        <ArrowUpRight size={18} className="work-arrow" />
                      </p>
                    </div>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="category-menu"
                        aria-label={`Acciones de ${c.nombre}`}
                      >
                        <MoreVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => handleEditCategory(c)}>
                        <Pencil />
                        Editar categoría
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/inventario?categoria=${c.id}`}>
                          <Package />
                          Gestionar inventario
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => handleDelete(c)}>
                        <Trash2 />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </article>
              )
            })}
          </div>
        )}
      </Workspace>
      <CategoryDialog
        open={dialogOpen}
        onOpenChange={handleDialogChange}
        formState={formState}
        onFormChange={setFormState}
        onSubmit={handleSubmit}
        saving={saving}
        isEditing={isEditing}
      />
    </AdminGuard>
  )
}
