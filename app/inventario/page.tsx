"use client"
import { Manage } from "@/components/shop/manage"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Metric, Workspace, WorkspaceLoading } from "@/components/operations/workspace"
import { PiecePhoto } from "@/components/operations/piece-photo"
import { Choices, SearchBox, ViewSwitch } from "@/components/operations/controls"
import "./inventory.css"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Plus,
  Boxes,
  Camera,
  Package,
  Wallet,
  Star,
  ArrowUpDown,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
  Warehouse,
} from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  createProduct as createInventoryProduct,
  deleteProduct as deleteInventoryProduct,
  deleteProductStock as deleteInventoryStock,
  fetchInventoryOverview,
  type InventoryCategory,
  type InventoryItem,
  type InventoryLocation,
  type InventoryProduct,
  upsertProductStock as upsertInventoryStock,
  updateProduct as updateInventoryProduct,
} from "@/lib/services/inventory"

import { LocationDialog } from "@/components/inventory/location-dialog"
import { ProductDialog } from "@/components/inventory/product-dialog"
import { StockDialog } from "@/components/inventory/stock-dialog"
import { type ProductFormState, type StockFormState } from "@/components/inventory/types"
import { getInitialProductForm, getInitialStockForm, buildProductMetadata } from "@/components/inventory/utils"
import { isWearableUrl, wearableUrl } from "@/lib/wearable"
import { AdminGuard } from "@/components/auth/admin-guard"

const ALL_LOCATIONS_VALUE = "all"

export default function InventarioPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [productos, setProductos] = useState<InventoryProduct[]>([])
  const [categorias, setCategorias] = useState<InventoryCategory[]>([])
  const [categoriaActiva, setCategoriaActiva] = useState<string>("Todos")
  const [grid, setGrid] = useState(false)
  const [cameraOnly, setCameraOnly] = useState(false)
  const [sort, setSort] = useState("original")
  const [failed, setFailed] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [locations, setLocations] = useState<InventoryLocation[]>([])
  const [locationFilterId, setLocationFilterId] = useState<string>(ALL_LOCATIONS_VALUE)
  const [loading, setLoading] = useState(true)
  const [savingProduct, setSavingProduct] = useState(false)
  const [savingStock, setSavingStock] = useState(false)
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [stockDialogOpen, setStockDialogOpen] = useState(false)
  const [productoEnEdicion, setProductoEnEdicion] = useState<InventoryProduct | null>(null)
  const [productoStock, setProductoStock] = useState<InventoryProduct | null>(null)
  const [productForm, setProductForm] = useState<ProductFormState>(getInitialProductForm())
  const [stockForm, setStockForm] = useState<StockFormState>(getInitialStockForm())
  const [locationDialogOpen, setLocationDialogOpen] = useState(false)
  const [, setLocationDialogContext] = useState<{ onCreated?: (location: InventoryLocation) => void } | null>(
    null,
  )

  const fetchData = useCallback(async () => {
    setFailed(false)
    setLoading(true)
    try {
      const { products, categories, locations: fetchedLocations } = await fetchInventoryOverview()
      setProductos(products)
      setCategorias(categories)
      const requested = new URLSearchParams(window.location.search).get("categoria")
      if (requested) setCategoriaActiva(categories.find((c) => c.id === requested)?.nombre ?? "Todos")
      setLocations(sortLocations(fetchedLocations))
      setLocationFilterId((current) => {
        if (current === ALL_LOCATIONS_VALUE) return current
        return fetchedLocations.some((location) => location.id === current) ? current : ALL_LOCATIONS_VALUE
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al cargar datos"
      if (message === "No autorizado" || message === "Permisos insuficientes") {
        router.replace("/")
        return
      }
      setFailed(true)
      toast({ title: "Error al cargar datos", description: message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, router])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (productDialogOpen) return
    const defaultLocationId = locations[0]?.id ?? ""
    setProductoEnEdicion(null)
    setProductForm(getInitialProductForm({ locationId: defaultLocationId }))
  }, [productDialogOpen, locations])

  useEffect(() => {
    if (stockDialogOpen) return
    const defaultLocationId = locations[0]?.id ?? ""
    setProductoStock(null)
    setStockForm(getInitialStockForm({ locationId: defaultLocationId }))
  }, [stockDialogOpen, locations])

  const openLocationDialog = useCallback((onCreated?: (location: InventoryLocation) => void) => {
    setLocationDialogContext({ onCreated })
    setLocationDialogOpen(true)
  }, [])

  const handleLocationCreated = useCallback((location: InventoryLocation) => {
    setLocations((prev) => sortLocations([...prev.filter((item) => item.id !== location.id), location]))
    setLocationDialogOpen(false)
    setLocationDialogContext((current) => {
      current?.onCreated?.(location)
      return null
    })
  }, [])

  const categoriasFiltro = useMemo(() => ["Todos", ...categorias.map((c) => c.nombre)], [categorias])
  const effectiveLocationId = locationFilterId === ALL_LOCATIONS_VALUE ? undefined : locationFilterId

  const productosFiltrados = useMemo(() => {
    return productos
      .filter((p) => {
        const categoriaNombre = p.categorias?.nombre ?? "Sin categoría"
        const matchCategoria = categoriaActiva === "Todos" || categoriaNombre === categoriaActiva
        const query = searchQuery.trim().toLowerCase()
        const matchSearch =
          query.length === 0 ||
          p.nombre.toLowerCase().includes(query) ||
          (p.sku?.toLowerCase().includes(query) ?? false) ||
          categoriaNombre.toLowerCase().includes(query)
        const matchLocation =
          !effectiveLocationId ||
          (Array.isArray(p.inventario_items) &&
            p.inventario_items.some(
              (item) => item.bodega_id === effectiveLocationId || item.bodega?.id === effectiveLocationId,
            ))
        return matchCategoria && matchSearch && matchLocation && (!cameraOnly || wearableUrl(p.metadata, p.sku))
      })
      .map((product) => ({ product, stock: sumStock(product.inventario_items, effectiveLocationId) }))
      .sort((a, b) => {
        if (sort === "name") return a.product.nombre.localeCompare(b.product.nombre, "es")
        if (sort === "stock") return a.stock - b.stock
        if (sort === "price") return (b.product.valor_unitario ?? 0) - (a.product.valor_unitario ?? 0)
        return 0
      })
  }, [categoriaActiva, effectiveLocationId, productos, searchQuery, cameraOnly, sort])

  const totalStock = productosFiltrados.reduce((sum, row) => sum + row.stock, 0)
  const totalValor = productosFiltrados.reduce(
    (sum, row) => sum + row.stock * (row.product.valor_unitario ?? 0),
    0,
  )
  const cameras = productosFiltrados.filter(({ product: p }) => wearableUrl(p.metadata, p.sku)).length

  const chooseCategory = (name: string) => {
    setCategoriaActiva(name)
    const url = new URL(window.location.href)
    const category = categorias.find((c) => c.nombre === name)
    if (category) url.searchParams.set("categoria", category.id)
    else url.searchParams.delete("categoria")
    window.history.replaceState(null, "", url)
  }
  const clearFilters = () => {
    chooseCategory("Todos")
    setSearchQuery("")
    setCameraOnly(false)
    setLocationFilterId(ALL_LOCATIONS_VALUE)
  }

  const abrirModalNuevoProducto = () => {
    setProductoEnEdicion(null)
    const defaultLocationId = locations[0]?.id ?? ""
    setProductForm(getInitialProductForm({ locationId: defaultLocationId }))
    setProductDialogOpen(true)
  }

  const abrirModalEditarProducto = (producto: InventoryProduct) => {
    setProductoEnEdicion(producto)
    const metadataImageUrl = producto.metadata?.image_url
    const primerItem =
      producto.inventario_items?.find(
        (item) =>
          effectiveLocationId &&
          (item.bodega_id === effectiveLocationId || item.bodega?.id === effectiveLocationId),
      ) ?? producto.inventario_items?.[0]
    const fallbackLocationId = primerItem?.bodega_id ?? primerItem?.bodega?.id ?? locations[0]?.id ?? ""

    const tallas = Array.isArray(producto.tallas)
      ? (producto.tallas as string[]).join(", ")
      : typeof producto.tallas === "string"
        ? producto.tallas
        : ""

    const colores = Array.isArray(producto.colores)
      ? (producto.colores as string[]).join(",")
      : typeof producto.colores === "string"
        ? producto.colores
        : ""

    // Map existing inventory items to form state
    const inventory = (producto.inventario_items || []).map((item) => ({
      locationId: item.bodega_id || item.bodega?.id || "",
      quantity: item.cantidad || 0,
    }))

    setProductForm({
      id: producto.id,
      nombre: producto.nombre ?? "",
      sku: producto.sku ?? "",
      categoriaId: producto.categoria_id ?? "",
      precio: producto.valor_unitario?.toString() ?? "",
      descripcion: producto.descripcion ?? "",
      estado: producto.estado ?? "disponible",
      destacado: Boolean(producto.destacado),
      imageUrl: typeof metadataImageUrl === "string" ? metadataImageUrl : "",
      wearableGlb: wearableUrl(producto.metadata) ?? "",
      stockInicial: "0",
      bodegaId: fallbackLocationId,
      tallas,
      colores,
      inventory,
    })
    setProductDialogOpen(true)
  }

  const abrirModalStock = (producto: InventoryProduct) => {
    const primerItem =
      producto.inventario_items?.find(
        (item) =>
          effectiveLocationId &&
          (item.bodega_id === effectiveLocationId || item.bodega?.id === effectiveLocationId),
      ) ?? producto.inventario_items?.[0]
    const defaultLocationId =
      primerItem?.bodega_id ?? primerItem?.bodega?.id ?? effectiveLocationId ?? locations[0]?.id ?? ""
    setProductoStock(producto)
    setStockForm({
      productId: producto.id,
      itemId: primerItem?.id ?? null,
      bodegaId: defaultLocationId,
      cantidad: primerItem?.cantidad?.toString() ?? "0",
      cantidadMinima: primerItem?.cantidad_minima?.toString() ?? "0",
      estado: primerItem?.estado ?? "ok",
    })
    setStockDialogOpen(true)
  }

  const handleGuardarProducto = async () => {
    if (!productForm.nombre.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" })
      return
    }

    if (productForm.wearableGlb.trim() && !isWearableUrl(productForm.wearableGlb.trim())) {
      toast({ title: "Usa una ruta local o una URL HTTPS a un archivo .glb", variant: "destructive" })
      return
    }

    setSavingProduct(true)
    const metadata = buildProductMetadata(productForm, productoEnEdicion?.metadata ?? null)
    const tallas = productForm.tallas
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0)
    const colores = productForm.colores.split(",").filter((c) => c.trim().length > 0)

    const basePayload = {
      nombre: productForm.nombre.trim(),
      sku: productForm.sku.trim() || null,
      categoria_id: productForm.categoriaId || null,
      valor_unitario: productForm.precio ? Number(productForm.precio) : null,
      descripcion: productForm.descripcion.trim() || null,
      estado: productForm.estado,
      destacado: productForm.destacado,
      metadata,
      tallas: tallas.length > 0 ? tallas : null,
      colores: colores.length > 0 ? colores : null,
      inventory: productForm.inventory, // Send the inventory array for updates too
    }

    try {
      if (productoEnEdicion) {
        await updateInventoryProduct(productoEnEdicion.id, basePayload)
      } else {
        const payload = {
          ...basePayload,
          stockInicial: 0, // Deprecated
          stockLocationId: null, // Deprecated
        }
        await createInventoryProduct(payload)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al guardar"
      toast({ title: "No pudimos guardar", description: message, variant: "destructive" })
      setSavingProduct(false)
      return
    }

    toast({
      title: productoEnEdicion ? "Producto actualizado" : "Producto creado",
      description: productoEnEdicion
        ? "Los datos se guardaron correctamente"
        : "Agregamos el producto al inventario",
    })

    setProductDialogOpen(false)
    setSavingProduct(false)
    await fetchData()
  }

  const handleEliminarProducto = async (producto: InventoryProduct) => {
    if (!confirm(`¿Eliminar ${producto.nombre}? Esta acción no se puede deshacer.`)) return
    try {
      await deleteInventoryProduct(producto.id)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al eliminar"
      toast({ title: "Error al eliminar", description: message, variant: "destructive" })
      return
    }
    toast({ title: "Producto eliminado" })
    await fetchData()
  }

  const handleGuardarStock = async () => {
    if (!stockForm.productId) return
    const cantidad = Number(stockForm.cantidad)
    if (Number.isNaN(cantidad) || cantidad < 0) {
      toast({ title: "Cantidad inválida", variant: "destructive" })
      return
    }
    if (!stockForm.bodegaId) {
      toast({
        title: "Selecciona una bodega",
        description: "Debes elegir en qué bodega se encuentra el stock.",
        variant: "destructive",
      })
      return
    }

    setSavingStock(true)
    const payload = {
      itemId: stockForm.itemId,
      bodegaId: stockForm.bodegaId,
      cantidad,
      cantidad_minima: Number(stockForm.cantidadMinima) || 0,
      estado: stockForm.estado,
    }

    try {
      await upsertInventoryStock(stockForm.productId, payload)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al guardar stock"
      toast({ title: "Error al guardar stock", description: message, variant: "destructive" })
      setSavingStock(false)
      return
    }

    toast({ title: "Stock actualizado" })
    setSavingStock(false)
    setStockDialogOpen(false)
    await fetchData()
  }

  const handleEliminarStock = async () => {
    if (!stockForm.itemId) return
    if (!confirm("¿Eliminar este registro de inventario?")) return
    try {
      await deleteInventoryStock(stockForm.productId, stockForm.itemId)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al eliminar stock"
      toast({ title: "Error al eliminar stock", description: message, variant: "destructive" })
      return
    }
    toast({ title: "Registro de inventario eliminado" })
    setStockDialogOpen(false)
    await fetchData()
  }

  return (
    <AdminGuard>
      <Workspace
        title="Inventario"
        caption="Productos, variantes y existencias por bodega."
        actions={
          <>
            <Button
              className="work-button work-secondary"
              onClick={() => openLocationDialog((location) => setLocationFilterId(location.id))}
            >
              <Warehouse />
              Nueva bodega
            </Button>
            <Button onClick={abrirModalNuevoProducto}>
              <Plus />
              Nuevo producto
            </Button>
          </>
        }
      >
        {loading ? (
          <WorkspaceLoading label="Cargando inventario" />
        ) : failed ? (
          <div className="work-sheet work-empty" role="alert">
            No pudimos cargar el inventario.<button onClick={fetchData}>Reintentar</button>
          </div>
        ) : (
          <>
            <section className="work-metrics" aria-label="Totales de la selección">
              <Metric label="Valor en COP" icon={Wallet} value={totalValor} currency />
              <Metric label="Productos" icon={Package} value={productosFiltrados.length} />
              <Metric label="Unidades" icon={Boxes} value={totalStock} />
              <Metric label="Con cámara" icon={Camera} value={cameras} />
            </section>
            <div className="stock-controls">
              <div className="work-tools">
                <SearchBox
                  value={searchQuery}
                  label="Buscar producto, categoría o SKU"
                  onChange={setSearchQuery}
                />
                <Select value={locationFilterId} onValueChange={setLocationFilterId}>
                  <SelectTrigger className="work-select" aria-label="Bodega">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_LOCATIONS_VALUE}>Todas las bodegas</SelectItem>
                    {locations.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger className="work-select" aria-label="Ordenar productos">
                    <ArrowUpDown size={14} />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="original">Ordenar</SelectItem>
                    <SelectItem value="name">Nombre A–Z</SelectItem>
                    <SelectItem value="stock">Menor stock</SelectItem>
                    <SelectItem value="price">Mayor precio</SelectItem>
                  </SelectContent>
                </Select>
                <ViewSwitch grid={grid} change={setGrid} />
              </div>
              <div className="work-tools">
                <Choices
                  label="Categoría del producto"
                  options={categoriasFiltro}
                  value={categoriaActiva}
                  change={chooseCategory}
                />
                <button
                  aria-pressed={cameraOnly}
                  className="work-button work-secondary stock-camera"
                  onClick={() => setCameraOnly((v) => !v)}
                >
                  <Camera size={16} />
                  Con cámara
                </button>
              </div>
            </div>
            <p className="sr-only" role="status">
              {productosFiltrados.length} productos
            </p>
            {!productosFiltrados.length ? (
              <div className="work-sheet work-empty">
                No encontramos productos para esta selección.
                <button onClick={clearFilters}>Limpiar filtros</button>
              </div>
            ) : (
              <section
                aria-label="Productos del inventario"
                className={grid ? "stock-grid" : "stock-table"}
                key={String(grid) + categoriaActiva + sort}
              >
                {!grid && (
                  <div className="stock-head" aria-hidden>
                    <span>Producto</span>
                    <span>Categoría</span>
                    <span>Stock</span>
                    <span>Precio</span>
                    <span>Estado</span>
                    <span />
                  </div>
                )}
                <div className="work-stagger">
                  {productosFiltrados.map(({ product: p, stock }) => {
                    const camera = wearableUrl(p.metadata, p.sku)
                    return (
                      <article key={p.id} className="stock-item">
                        <Link className="stock-product" href={`/productos/${p.id}`}>
                          <span className="work-thumb">
                            <PiecePhoto image={p.metadata?.image_url} sku={p.sku} large={grid} />
                          </span>
                          <span>
                            {p.destacado && <Star aria-label="Destacado" size={14} />}
                            {p.nombre}
                            <small>{p.sku}</small>
                          </span>
                        </Link>
                        <span className="stock-category">{p.categorias?.nombre ?? "Sin categoría"}</span>
                        <button
                          className="stock-units"
                          data-empty={!stock}
                          onClick={() => abrirModalStock(p)}
                          aria-label={`Gestionar stock de ${p.nombre}, ${stock} unidades`}
                        >
                          {stock} uds.
                          <Pencil size={13} />
                        </button>
                        <strong className="stock-price">
                          {p.valor_unitario == null ? "—" : formatCOP.format(p.valor_unitario)}
                        </strong>
                        <span className="stock-state">
                          <span className="work-tag" data-off={p.estado !== "disponible"}>
                            {p.estado === "catalogo" ? "Catálogo" : p.estado}
                          </span>
                          {camera && <Camera size={15} aria-label="Con cámara" />}
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              className="stock-more"
                              variant="ghost"
                              size="icon"
                              aria-label={`Acciones de ${p.nombre}`}
                            >
                              <MoreVertical />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => abrirModalEditarProducto(p)}>
                              <Pencil />
                              Editar producto
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => abrirModalStock(p)}>
                              <Warehouse />
                              Gestionar stock
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/productos/${p.id}`}>
                                <Eye />
                                Ver detalles
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onSelect={() => handleEliminarProducto(p)}>
                              <Trash2 />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}
        <div className="stock-variants">
          <Manage mode="stock" />
        </div>
        <ProductDialog
          open={productDialogOpen}
          onOpenChange={setProductDialogOpen}
          categorias={categorias}
          locations={locations}
          productForm={productForm}
          onFormChange={setProductForm}
          onSubmit={handleGuardarProducto}
          saving={savingProduct}
          isEditing={Boolean(productoEnEdicion)}
          onRequestNewLocation={() =>
            openLocationDialog((location) => {
              setProductForm((prev) => ({ ...prev, bodegaId: location.id }))
            })
          }
        />

        <StockDialog
          open={stockDialogOpen}
          onOpenChange={setStockDialogOpen}
          product={productoStock}
          locations={locations}
          stockForm={stockForm}
          onFormChange={setStockForm}
          saving={savingStock}
          onSubmit={handleGuardarStock}
          onDelete={handleEliminarStock}
          onRequestNewLocation={() =>
            openLocationDialog((location) => {
              setStockForm((prev) => ({
                ...prev,
                bodegaId: location.id,
                itemId: null,
                cantidad: "0",
                cantidadMinima: "0",
                estado: "ok",
              }))
            })
          }
        />

        <LocationDialog
          open={locationDialogOpen}
          onOpenChange={(open: boolean) => {
            setLocationDialogOpen(open)
            if (!open) {
              setLocationDialogContext(null)
            }
          }}
          onCreated={handleLocationCreated}
        />
      </Workspace>
    </AdminGuard>
  )
}

const formatCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
})

function sortLocations(locations: InventoryLocation[]) {
  return [...locations].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }))
}

function sumStock(items: InventoryItem[], locationId?: string) {
  if (!Array.isArray(items)) return 0
  return items.reduce((acc, item) => {
    if (locationId && item.bodega_id !== locationId && item.bodega?.id !== locationId) {
      return acc
    }
    return acc + (item.cantidad ?? 0)
  }, 0)
}
