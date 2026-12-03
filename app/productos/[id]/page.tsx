"use client"

import { GarmentGallery } from "@/components/virtual-try-on/garment-gallery"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Edit, Heart, Loader2, Share2, Ruler } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiFetch } from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { GarmentStage } from "@/components/virtual-try-on/garment-stage"
import { garmentModelUrl } from "@/lib/garment-model"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatCurrency } from "@/components/virtual-try-on/types"
import { GeminiTryOnDialog } from "@/components/virtual-try-on/gemini-try-on-dialog"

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
  const router = useRouter()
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

  // Try-On Session State
  const sessionGeneration = useRef(0)
  const sessionIdRef = useRef<string | null>(null)
  const itemIdRef = useRef<string | null>(null)
  const sessionStartTimeRef = useRef<number | null>(null)

  // Measurements State
  const [measurementsOpen, setMeasurementsOpen] = useState(false)
  const [measurements, setMeasurements] = useState({
    altura_cm: '',
    peso_kg: '',
    pecho_cm: '',
    cintura_cm: '',
    cadera_cm: '',
    complexion: 'media'
  })
  const [savingMeasurements, setSavingMeasurements] = useState(false)

  const productoId = params?.id

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUserRole(localStorage.getItem("userRole"))
    }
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
    const role = localStorage.getItem("userRole")
    if (!role) {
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
  }, [productoId])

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
          await refreshFavorite()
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
  }, [productoId, refreshFavorite])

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

  const modelUrl = garmentModelUrl(producto?.metadata?.model_url)

  useEffect(() => {
    const fetchMeasurements = async () => {
      try {
        const response = await apiFetch<{ measurements: any }>('/api/user/measurements')
        if (response.measurements) {
          setMeasurements({
            altura_cm: response.measurements.altura_cm || '',
            peso_kg: response.measurements.peso_kg || '',
            pecho_cm: response.measurements.pecho_cm || '',
            cintura_cm: response.measurements.cintura_cm || '',
            cadera_cm: response.measurements.cadera_cm || '',
            complexion: response.measurements.complexion || 'media'
          })
        }
      } catch (error) {
        console.error("Error fetching measurements", error)
      }
    }
    if (userRole) {
      fetchMeasurements()
    }
  }, [userRole])

  const handleSaveMeasurements = async () => {
    setSavingMeasurements(true)
    try {
      const response = await apiFetch('/api/user/measurements', {
        method: 'POST',
        body: JSON.stringify(measurements)
      })
      toast({ title: "Medidas guardadas", description: "Tus medidas se usarán para recomendaciones más precisas." })
      setMeasurementsOpen(false)
    } catch (error) {
      toast({
        title: "Error al guardar",
        description: error instanceof Error ? error.message : "Intenta nuevamente",
        variant: "destructive",
      })
    } finally {
      setSavingMeasurements(false)
    }
  }

  const startSession = async () => {
    if (!productoId) return

    const generation = ++sessionGeneration.current
    try {
      const response = await apiFetch<{ sessionId: string; itemId: string }>("/api/tryon-sessions", {
        method: "POST",
        body: JSON.stringify({
          productId: productoId,
          device: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
          platform: "web",
          origin: "product-detail-3d",
        }),
      })

      if (response.sessionId && response.itemId) {
        if (generation !== sessionGeneration.current) {
          await apiFetch(`/api/tryon-sessions/${response.sessionId}`, {
            method: "PATCH",
            body: JSON.stringify({
              endedAt: new Date().toISOString(),
              lastItem: { itemId: response.itemId, status: "parcial" },
            }),
          })
          return
        }
        sessionIdRef.current = response.sessionId
        itemIdRef.current = response.itemId
        sessionStartTimeRef.current = Date.now()
      }
    } catch (error) {
      console.error("Failed to start try-on session", error)
      if (error instanceof Error && (error.message === "No autorizado" || error.message.includes("401"))) {
        toast({
          title: "Sesión expirada",
          description: "Por favor inicia sesión nuevamente.",
        })
        // Clear invalid state
        localStorage.removeItem("userRole")
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
      }
    }
  }

  const endSession = async (status: "exito" | "parcial" = "exito") => {
    sessionGeneration.current++
    const sessionId = sessionIdRef.current
    const itemId = itemIdRef.current
    if (!sessionId) return

    const duration = sessionStartTimeRef.current ? (Date.now() - sessionStartTimeRef.current) / 1000 : 0

    sessionIdRef.current = null
    itemIdRef.current = null
    sessionStartTimeRef.current = null
    try {
      await apiFetch(`/api/tryon-sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify({
          endedAt: new Date().toISOString(),
          lastItem: itemId
            ? {
                itemId,
                status,
                durationSeconds: duration,
              }
            : undefined,
        }),
      })
    } catch (error) {
      console.error("Failed to end try-on session", error)
    }
  }

  // End session on unmount if active
  useEffect(() => {
    return () => {
      sessionGeneration.current++
      if (sessionIdRef.current) {
        // We can't await in cleanup, but we can trigger the call
        const sessionId = sessionIdRef.current
        const itemId = itemIdRef.current
        const startTime = sessionStartTimeRef.current
        const duration = startTime ? (Date.now() - startTime) / 1000 : 0
        
        // Use beacon or fetch with keepalive if possible, but simple fetch is better than nothing
        // Note: apiFetch might not work if component unmounts quickly, but let's try
        fetch(`/api/tryon-sessions/${sessionId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                endedAt: new Date().toISOString(),
                lastItem: itemId ? { itemId, status: "parcial", durationSeconds: duration } : undefined
            }),
            keepalive: true
        }).catch(e => console.error("Cleanup session end failed", e))
      }
    }
  }, [])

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
            <LiveFitting key={producto.id} product={producto} />
            {modelUrl && <GarmentStage key={producto.id + modelUrl} src={modelUrl} name={producto.nombre}
              poster={producto.metadata?.image_url} onReady={userRole ? startSession : undefined} onClose={() => void endSession()} />}
            {modelUrl ? <details className="rounded-xl border p-4"><summary className="cursor-pointer font-medium">Fotografías de la prenda</summary>
              <GarmentGallery key={producto.id} name={producto.nombre} cover={producto.metadata?.image_url} gallery={producto.metadata?.gallery} />
            </details> : <GarmentGallery key={producto.id} name={producto.nombre} cover={producto.metadata?.image_url} gallery={producto.metadata?.gallery} />}
            {!modelUrl && <p className="text-sm text-muted-foreground">Esta prenda está disponible en fotografía. <Link href="/" className="underline underline-offset-4">Explorar las muestras 3D del estudio</Link></p>}
          </div>

          <div>
            <div className="mb-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-muted-foreground">{producto.categorias?.nombre ?? "Sin categoría"}</p>
                {modelUrl && <Badge variant="secondary">Prenda 3D</Badge>}
              </div>
              <h1 className="font-serif text-5xl tracking-tight font-medium text-foreground mb-4">{producto.nombre}</h1>
              <p className="text-3xl font-bold text-foreground mb-6">{formatCurrency(producto.valor_unitario)}</p>
            </div>

            <div className="space-y-3 mb-8">
              <div>
                <div className="w-full">
                  {producto.metadata?.image_url ? <GeminiTryOnDialog
                    productImage={producto.metadata.image_url}
                    productName={producto.nombre}
                    className="w-full shadow-sm"
                  /> : <Button disabled className="w-full">Sin foto para IA</Button>}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 p-1 bg-muted/40 rounded-lg border border-border/50">
                {userRole && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="flex-1 h-9 px-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => setMeasurementsOpen(true)}
                  >
                    <Ruler className="mr-2 h-3.5 w-3.5" />
                    Medidas
                  </Button>
                )}
                
                {userRole && <div className="w-px h-4 bg-border/50" />}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "flex-1 h-9 px-2 text-xs sm:text-sm",
                    isFavorited ? "text-red-500 hover:text-red-600 hover:bg-red-50" : "text-muted-foreground hover:text-foreground"
                  )}
                  disabled={favoriteLoading}
                  onClick={handleFavorite}
                >
                  {favoriteLoading ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Heart className={cn("mr-2 h-3.5 w-3.5", isFavorited && "fill-current")} />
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

      <Dialog open={measurementsOpen} onOpenChange={setMeasurementsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mis Medidas Corporales</DialogTitle>
            <DialogDescription>
              Ingresa tus medidas para obtener recomendaciones de talla más precisas.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="altura">Altura (cm)</Label>
                <Input 
                  id="altura" 
                  type="number" 
                  placeholder="170" 
                  value={measurements.altura_cm}
                  onChange={(e) => setMeasurements({...measurements, altura_cm: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="peso">Peso (kg)</Label>
                <Input 
                  id="peso" 
                  type="number" 
                  placeholder="70" 
                  value={measurements.peso_kg}
                  onChange={(e) => setMeasurements({...measurements, peso_kg: e.target.value})}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pecho">Pecho (cm)</Label>
                <Input 
                  id="pecho" 
                  type="number" 
                  placeholder="90" 
                  value={measurements.pecho_cm}
                  onChange={(e) => setMeasurements({...measurements, pecho_cm: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cintura">Cintura (cm)</Label>
                <Input 
                  id="cintura" 
                  type="number" 
                  placeholder="80" 
                  value={measurements.cintura_cm}
                  onChange={(e) => setMeasurements({...measurements, cintura_cm: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cadera">Cadera (cm)</Label>
                <Input 
                  id="cadera" 
                  type="number" 
                  placeholder="95" 
                  value={measurements.cadera_cm}
                  onChange={(e) => setMeasurements({...measurements, cadera_cm: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="complexion">Complexión</Label>
              <Select 
                value={measurements.complexion} 
                onValueChange={(val) => setMeasurements({...measurements, complexion: val})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona tu complexión" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="delgada">Delgada</SelectItem>
                  <SelectItem value="media">Media</SelectItem>
                  <SelectItem value="atletica">Atlética</SelectItem>
                  <SelectItem value="robusta">Robusta</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSaveMeasurements} disabled={savingMeasurements} className="w-full mt-4">
              {savingMeasurements ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar Medidas
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

