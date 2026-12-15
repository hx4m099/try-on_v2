"use client"

import { byKey } from "@/lib/assortment"
import { wearableUrl } from "@/lib/wearable"
import { department } from "@/lib/department"
import { isSeedProduct } from "@/lib/studio-collection"
import { catalogPhotos } from "@/lib/catalog-image"
import { GarmentGallery } from "@/components/virtual-try-on/garment-gallery"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Edit, Check, Heart, Loader2, Share2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { apiFetch } from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { formatCurrency } from "@/components/virtual-try-on/types"

type InventarioItem = {
  id: string
  ubicacion: string
  cantidad: number
}

type ProductoDetalle = {
  id: string
  nombre: string
  descripcion: string | null
  categoria_id: string | null
  categorias?: { id: string; nombre: string } | null
  valor_unitario: number | null
  metadata: Record<string, any> | null
  sku: string | null
  estado: string
  inventario_items: InventarioItem[]
  colores?: string[]
  tallas?: string[] | string
}

function Detalle({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground text-right">{value}</span>
    </div>
  )
}

export default function ProductoDetallePage() {
  const params = useParams<{ id: string }>()
  const [userRole, setUserRole] = useState<string | null>(null)
  const [producto, setProducto] = useState<ProductoDetalle | null>(null)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFavorited, setIsFavorited] = useState(false)
  const [favoriteLoading, setFavoriteLoading] = useState(false)
  const [shareLoading, setShareLoading] = useState(false)
  const [shareUrl, setShareUrl] = useState("")
  const viewLoggedRef = useRef(false)
  const { toast } = useToast()

  const productoId = byKey(params?.id)?.id ?? params?.id

  useEffect(() => {
    const request = new AbortController()
    apiFetch<{data: {role: string} | null}>("/api/auth/me", {signal: request.signal})
      .then(({data}) => { if (!request.signal.aborted) setUserRole(data?.role ?? null) })
      .catch(() => {})
    return () => request.abort()
  }, [])

  const registerEvent = useCallback(
    async (eventType: "view" | "share", metadata?: Record<string, unknown>) => {
      if (!productoId) return

      await apiFetch(`/api/product-events`, {
        method: "POST",
        body: JSON.stringify({
          productId: productoId,
          eventType,
          metadata,
        }),
      })
    },
    [productoId],
  )

  const refreshFavorite = useCallback(async () => {
    if (!productoId) {
      setIsFavorited(false)
      return
    }

    // Check if user is logged in before fetching to avoid 401 errors
    if (!userRole) {
      setIsFavorited(false)
      return
    }

    try {
      const response = await apiFetch<{ favorited: boolean }>(`/api/products/${productoId}/favorite`)
      setIsFavorited(Boolean(response?.favorited))
    } catch (error) {
      if (error instanceof Error && /(No autorizado|Permisos insuficientes)/i.test(error.message)) {
        setIsFavorited(false)
      }
    }
  }, [productoId, userRole])

  useEffect(() => { void refreshFavorite() }, [refreshFavorite])

  useEffect(() => {
    if (!productoId) return
    const fetchProducto = async () => {
      setLoading(true)
      try {
        const response = await apiFetch<{ data: ProductoDetalle }>(`/api/products/${productoId}`)
        if (!response.data) {
          setError("Producto no encontrado")
          setProducto(null)
        } else {
          setProducto(response.data)
          setError(null)
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "No pudimos cargar el producto"
        setError(message)
        setProducto(null)
      } finally {
        setLoading(false)
      }
    }

    fetchProducto()
  }, [productoId])

  useEffect(() => {
    if (typeof window !== "undefined" && productoId) {
      setShareUrl(`${window.location.origin}/productos/${productoId}`)
    }
  }, [productoId])

  useEffect(() => {
    viewLoggedRef.current = false
    setIsFavorited(false)
    setFavoriteLoading(false)
    setShareLoading(false)
    setSelectedColor(null)
    setSelectedSize(null)
  }, [productoId])

  useEffect(() => {
    if (!producto || !productoId || viewLoggedRef.current) {
      return
    }

    viewLoggedRef.current = true
    registerEvent("view").catch(() => {
      viewLoggedRef.current = false
    })
  }, [producto, productoId, registerEvent])

  const handleFavorite = useCallback(async () => {
    if (favoriteLoading) {
      return
    }

    try {
      setFavoriteLoading(true)
      if (!productoId) {
        throw new Error("Producto inválido")
      }

      if (isFavorited) {
        await apiFetch(`/api/products/${productoId}/favorite`, { method: "DELETE" })
        setIsFavorited(false)
        toast({ title: "Favorito eliminado", description: "Ya no seguirá en tu lista." })
      } else {
        await apiFetch(`/api/products/${productoId}/favorite`, { method: "POST" })
        setIsFavorited(true)
        toast({ title: "Producto guardado", description: "Lo tendrás presente en tus métricas." })
      }
    } catch (error) {
      if (error instanceof Error && /(No autorizado|Permisos insuficientes)/i.test(error.message)) {
        toast({ title: "Inicia sesión", description: "Necesitas iniciar sesión para administrar favoritos." })
        return
      }

      toast({
        title: "No pudimos guardar",
        description: error instanceof Error ? error.message : "Intenta nuevamente en unos segundos.",
        variant: "destructive",
      })
    } finally {
      setFavoriteLoading(false)
    }
  }, [favoriteLoading, isFavorited, productoId, toast])

  const handleShare = async () => {
    if (!productoId || shareLoading) {
      return
    }

    try {
      setShareLoading(true)
      const url = shareUrl || (typeof window !== "undefined" ? window.location.href : "")
      const nav =
        typeof navigator !== "undefined"
          ? (navigator as Navigator & {
              share?: Navigator["share"]
              clipboard?: Navigator["clipboard"]
            })
          : undefined
      let shared = false
      let shareMethod: "web-share" | "clipboard" | null = null

      if (nav?.share && typeof nav.share === "function") {
        await nav.share({ title: producto?.nombre, text: producto?.descripcion ?? undefined, url })
        shared = true
        shareMethod = "web-share"
        toast({ title: "Gracias por compartir", description: "Más personas podrán descubrir esta prenda." })
      } else if (nav?.clipboard && typeof nav.clipboard.writeText === "function" && url) {
        await nav.clipboard.writeText(url)
        shared = true
        shareMethod = "clipboard"
        toast({ title: "Enlace copiado", description: "Ya puedes pegarlo donde prefieras." })
      }

      if (shared) {
        // Don't block or error if analytics fails
        registerEvent("share", { method: shareMethod ?? "unknown" }).catch((err) => 
          console.warn("Analytics warning:", err)
        )
      } else {
        toast({
          title: "No pudimos compartir",
          description: "Copia manualmente el enlace desde la barra del navegador.",
          variant: "destructive",
        })
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return
      }

      toast({
        title: "No pudimos compartir",
        description: error instanceof Error ? error.message : "Intenta nuevamente más tarde.",
        variant: "destructive",
      })
    } finally {
      setShareLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">

        <main className="container mx-auto px-4 py-16 flex flex-col items-center gap-4 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
          Cargando producto...
        </main>
      </div>
    )
  }

  if (error || !producto) {
    return (
      <div className="min-h-screen bg-background">

        <main className="container mx-auto px-4 py-16 text-center">
          <h2 className="font-display text-3xl text-foreground mb-4">No pudimos cargar el producto</h2>
          <p className="text-muted-foreground mb-6">{error ?? "Revisa el enlace e intenta nuevamente."}</p>
          <Button asChild>
            <Link href="/productos">Regresar al catálogo</Link>
          </Button>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">

      <main className="container mx-auto px-4 py-8">
        <Link
          href="/productos"
          className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al catálogo
        </Link>

        <div className="product-studio grid items-start gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <div className="min-w-0 space-y-4">
            <GarmentGallery sku={producto.sku} model={wearableUrl(producto.metadata, producto.sku)} key={producto.id} name={producto.nombre}
              gallery={catalogPhotos(producto.sku, producto.metadata)} />
            {wearableUrl(producto.metadata, producto.sku) && <LiveFitting src={wearableUrl(producto.metadata, producto.sku)!} name={producto.nombre} chart={producto.metadata?.shoulder_size_chart} label="Probar con la cámara" />}
          </div>

          <div>
            <div className="mb-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-muted-foreground">{department(producto.categorias?.nombre)}</p>
                {isSeedProduct(producto.sku) && <Badge variant="secondary">Producto de demostración</Badge>}
              </div>
              <h1 className="font-display text-5xl tracking-tight font-semibold text-foreground mb-4">{producto.nombre}</h1>
              <p className="text-3xl font-bold text-foreground mb-6">{formatCurrency(producto.valor_unitario)}</p>
            </div>

            <div className="space-y-3 mb-8">
              <div className="flex items-center justify-between gap-1 p-1 bg-muted/40 rounded-lg border border-border/50">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "flex-1 h-9 px-2 text-xs sm:text-sm",
                    isFavorited ? "text-foreground hover:bg-secondary" : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-pressed={isFavorited} disabled={favoriteLoading}
                  onClick={handleFavorite}
                >
                  {favoriteLoading ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    isFavorited ? <Check className="favorite-confirm mr-2 h-3.5 w-3.5"/> : <Heart className="mr-2 h-3.5 w-3.5"/>
                  )}
                  {isFavorited ? "Guardado" : "Guardar"}
                </Button>

                <div className="w-px h-4 bg-border/50" />

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="flex-1 h-9 px-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground"
                  disabled={shareLoading}
                  onClick={handleShare}
                >
                  {shareLoading ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Share2 className="mr-2 h-3.5 w-3.5" />
                  )}
                  Compartir
                </Button>
              </div>

              {userRole === "admin" && (
                <Button variant="outline" size="sm" asChild className="w-full h-8 text-xs border-dashed text-muted-foreground">
                  <Link href={`/inventario?edit=${producto.id}`}>
                    <Edit className="mr-2 h-3.5 w-3.5" />Editar Producto
                  </Link>
                </Button>
              )}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Información</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="py-2 border-b border-border last:border-b-0">
                    <p className="text-foreground leading-relaxed whitespace-pre-line">
                      {producto.descripcion ?? "Aún no hay descripción para este producto."}
                    </p>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border last:border-b-0 items-center">
                    <span className="text-muted-foreground">Colores disponibles</span>
                    <div className="flex flex-wrap gap-2 justify-end">
                       {producto.colores && producto.colores.length > 0 ? (
                          producto.colores.map((c, i) => {
                            const parts = c.split(":")
                            const code = parts.length > 1 ? parts[1] : parts[0]
                            const isSelected = selectedColor === code
                            return (
                              <button 
                                key={i} 
                                className={cn(
                                  "h-9 w-9 rounded-full border shadow-sm transition-all",
                                  isSelected ? "ring-2 ring-primary ring-offset-2 border-primary" : "border-border hover:scale-110"
                                )}
                                style={{ backgroundColor: code }} 
                                aria-pressed={isSelected}
                                aria-label={parts[0]}
                                title={parts[0]}
                                onClick={() => {
                                  setSelectedColor(code)
                                }}
                              />
                            )
                          })
                       ) : (
                         <span className="font-medium text-foreground">No especificado</span>
                       )}
                    </div>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border last:border-b-0 items-center">
                    <span className="text-muted-foreground">Tallas disponibles</span>
                    <div className="flex gap-1.5 justify-end flex-wrap max-w-[60%]">
                       {(() => {
                         const tallasRaw = producto.tallas
                         const tallas = Array.isArray(tallasRaw) 
                           ? tallasRaw 
                           : typeof tallasRaw === 'string' 
                             ? tallasRaw.split(',').map(t => t.trim()).filter(Boolean)
                             : []
                         
                         if (tallas.length > 0) {
                           return tallas.map((t, i) => {
                             const isSelected = selectedSize === t
                             return (
                               <button 
                                 key={i} 
                                 className={cn(
                                   "min-w-[2rem] h-8 px-2 rounded-md border text-sm font-medium transition-all",
                                   isSelected 
                                     ? "bg-primary text-primary-foreground border-primary" 
                                     : "bg-background text-foreground border-border hover:border-primary/50"
                                 )}
                                 aria-pressed={isSelected}
                                 onClick={() => setSelectedSize(t)}
                               >
                                 {t}
                               </button>
                             )
                           })
                         }
                         return <span className="font-medium text-foreground">No especificado</span>
                       })()}
                    </div>
                  </div>
                  <Detalle label="Ubicación de prendas" value={producto.inventario_items.map((i) => i.ubicacion).join(", ") || "Sin registros"} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

      </main>


    </div>
  )
}

