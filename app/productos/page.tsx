"use client"

import { byKey, initialProducts, publicPath, visibleCategories } from "@/lib/assortment"
import { department } from "@/lib/department"
import { wearableUrl } from "@/lib/wearable"
import { isSeedProduct } from "@/lib/studio-collection"

import { TransitionLink as Link } from "@/components/storefront/transition-link"
import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowUpRight, Camera, ChevronDown, SlidersHorizontal } from "lucide-react"

import { apiFetch } from "@/lib/api-client"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { ProductPhoto } from "@/components/virtual-try-on/product-photo"
import { catalogPhotos } from "@/lib/catalog-image"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"

type Categoria = {
  id: string
  nombre: string
}

type Producto = {
  id: string
  nombre: string
  descripcion: string | null
  categoria_id: string | null
  categorias?: Categoria | null
  valor_unitario: number | null
  metadata: Record<string, any> | null
  destacado: boolean
  estado: string
  sku: string | null
  created_at?: string
  nuevo?: boolean
  colores?: string[]
  tallas?: string[]
}

export default function ProductosPage() {
  const [loadError, setLoadError] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Todos"])
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [hoveredCard, setHoveredCard] = useState<string | null>(null)
  const [productos, setProductos] = useState<Producto[]>(initialProducts)
  const categorias = visibleCategories.map(c => ({ id:c.id,nombre:c.name }))
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const cameraOnly = searchParams.get("camara") === "1"
  function setCameraOnly(enabled: boolean) {
    const url = new URL(window.location.href)
    if (enabled) url.searchParams.set("camara", "1")
    else url.searchParams.delete("camara")
    window.history.replaceState(null, "", url)
  }
  const [showFilters, setShowFilters] = useState(true)
  const [sortBy, setSortBy] = useState("destacados")
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 0])

  const { minPrice, maxPrice } = useMemo(() => {
    if (productos.length === 0) return { minPrice: 0, maxPrice: 0 }
    const prices = productos.map(p => p.valor_unitario || 0)
    return {
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices)
    }
  }, [productos])

  useEffect(() => {
    if (maxPrice > 0) {
       setPriceRange([minPrice, maxPrice])
    }
  }, [minPrice, maxPrice])

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => {
      if (category === "Todos") {
        return ["Todos"]
      }
      
      // If currently "Todos" is selected, clear it and start with the new category
      let newCategories = prev.includes("Todos") ? [] : [...prev]
      
      if (newCategories.includes(category)) {
        newCategories = newCategories.filter(c => c !== category)
      } else {
        newCategories.push(category)
      }
      
      // If nothing selected, go back to Todos
      if (newCategories.length === 0) {
        return ["Todos"]
      }
      
      return newCategories
    })
  }

  const fetchData = async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const productosResponse = await apiFetch<{ data: Producto[] }>("/api/products")

      const productos = (productosResponse.data ?? []).map((producto: Producto) => {
        return {
          ...producto,
          nuevo: esNuevo(producto.created_at),
        }
      })

      setProductos(productos)
    } catch (error) {
      console.error(error)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void fetchData() }, [])

  useEffect(() => {
    const category = searchParams.get("categoria")
    setSelectedCategories(category && visibleCategories.some(c => c.name === category) ? [category] : ["Todos"])
  }, [searchParams])

  const availableSizes = useMemo(() => {
    const sizes = new Set<string>()
    productos.forEach(p => {
      p.tallas?.forEach(t => sizes.add(t))
    })
    return Array.from(sizes).sort()
  }, [productos])

  const availableColors = useMemo(() => {
    const colors = new Map<string, string>()
    productos.forEach(p => {
      p.colores?.forEach(c => {
        const parts = c.split(":")
        const name = parts[0]?.trim()
        const code = parts.length > 1 ? parts[1]?.trim() : name
        if (code && !colors.has(code)) {
          colors.set(code, name)
        }
      })
    })
    return Array.from(colors.entries()).map(([code, name]) => ({ code, name }))
  }, [productos])

  const toggleSize = (size: string) => {
    setSelectedSizes(prev => 
      prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size]
    )
  }

  const toggleColor = (colorCode: string) => {
    setSelectedColors(prev => 
      prev.includes(colorCode) ? prev.filter(c => c !== colorCode) : [...prev, colorCode]
    )
  }

  const productosFiltrados = useMemo(() => {
    const query = (searchParams.get("search") ?? "").trim().toLowerCase()
    return productos.filter((producto) => {
      if (searchParams.get("perchero") === "1" && !byKey(producto.id)?.rack) return false
      const categoria = department(producto.categorias?.nombre)
      const matchCategoria = selectedCategories.includes("Todos") || selectedCategories.includes(categoria)
      
      const matchSize = selectedSizes.length === 0 || 
        (producto.tallas && producto.tallas.some(t => selectedSizes.includes(t)))

      const matchColor = selectedColors.length === 0 ||
        (producto.colores && producto.colores.some(c => {
           const parts = c.split(":")
           const code = parts.length > 1 ? parts[1]?.trim() : parts[0]?.trim()
           return selectedColors.includes(code)
        }))

      const matchAr = !cameraOnly || wearableUrl(producto.metadata, producto.sku)

      const price = producto.valor_unitario || 0
      const matchPrice = price >= priceRange[0] && price <= priceRange[1]

      const matchSearch =
        query.length === 0 ||
        producto.nombre.toLowerCase().includes(query) ||
        (producto.sku?.toLowerCase().includes(query) ?? false) ||
        categoria.toLowerCase().includes(query)
      return matchCategoria && matchSearch && matchSize && matchColor && matchAr && matchPrice
    })
  }, [productos, selectedCategories, searchParams, selectedSizes, selectedColors, cameraOnly, priceRange])

  const productoDestacado = productosFiltrados.find((p) => p.destacado) ?? null
  const productosRegulares = productoDestacado
    ? productosFiltrados.filter((p) => p.id !== productoDestacado.id)
    : productosFiltrados
  
  const allProducts = useMemo(() => {
    let products = productoDestacado ? [productoDestacado, ...productosRegulares] : productosRegulares
    
    return [...products].sort((a, b) => {
      switch (sortBy) {
        case "precio-asc":
          return (a.valor_unitario || 0) - (b.valor_unitario || 0)
        case "precio-desc":
          return (b.valor_unitario || 0) - (a.valor_unitario || 0)
        case "nuevo":
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        case "destacados":
        default:
          // Keep featured first, then sort by date
          if (a.destacado && !b.destacado) return -1
          if (!a.destacado && b.destacado) return 1
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      }
    })
  }, [productoDestacado, productosRegulares, sortBy])

  return (
    <div className="min-h-screen bg-background">

      <main className="container mx-auto px-4 py-8">
        <header className="catalog-masthead edition-enter studio-banner">
          <div>
            <h1>{cameraOnly ? <>Con <em>cámara</em></> : <>La <em>colección</em></>}</h1>
            <p>{cameraOnly ? "Prueba una pieza o combina varias en el probador." : "Prendas y accesorios para combinar a tu manera."}</p>
          </div>
          <button type="button" aria-pressed={cameraOnly} onClick={()=>setCameraOnly(!cameraOnly)}>
            <Camera size={18}/>{cameraOnly ? "Ver todo el catálogo" : "Solo con cámara"}
          </button>
        </header>
        <div className="flex flex-col lg:flex-row">
          {/* Sidebar Filters - Desktop */}
          <aside 
            className={cn(
              "hidden lg:block flex-shrink-0 transition-all duration-500 ease-in-out overflow-hidden",
              showFilters ? "w-64 opacity-100 mr-8 translate-x-0" : "w-0 opacity-0 mr-0 -translate-x-8"
            )}
          >
            <div className="w-64 space-y-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl font-bold">Filtros</h2>
              </div>
              
              <Accordion type="multiple" defaultValue={["categorias", "tallas", "colores", "tecnologia", "precio"]} className="w-full">
                <AccordionItem value="tecnologia" className="border-none">
                  <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Tecnología</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-1 pt-1">
                      <div 
                        className={cn(
                          "flex items-center space-x-2 p-2 rounded-md transition-colors cursor-pointer group",
                          cameraOnly ? "bg-primary" : "hover:bg-secondary"
                        )}
                      >
                        <Checkbox 
                          id="ar-filter" 
                          checked={cameraOnly}
                          onCheckedChange={(checked) => setCameraOnly(checked as boolean)}
                          className={cn(
                            "border-primary",
                            cameraOnly
                              ? "border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary"
                              : "group-hover:border-foreground"
                          )}
                        />
                        <Label 
                          htmlFor="ar-filter" 
                          className={cn(
                            "text-sm font-medium leading-none cursor-pointer w-full",
                            cameraOnly ? "text-primary-foreground" : "group-hover:text-secondary-foreground"
                          )}
                        >
                          Con probador virtual
                        </Label>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="categorias" className="border-none">
                  <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Categoría</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-1 pt-1">
                      <div 
                        className={cn(
                          "flex items-center space-x-2 p-2 rounded-md transition-colors cursor-pointer group",
                          selectedCategories.includes("Todos") ? "bg-primary" : "hover:bg-secondary"
                        )}
                      >
                        <Checkbox 
                          id="cat-all" 
                          checked={selectedCategories.includes("Todos")}
                          onCheckedChange={() => toggleCategory("Todos")}
                          className={cn(
                            "border-primary",
                            selectedCategories.includes("Todos") 
                              ? "border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary"
                              : "group-hover:border-foreground"
                          )}
                        />
                        <Label 
                          htmlFor="cat-all" 
                          className={cn(
                            "text-sm font-medium leading-none cursor-pointer w-full",
                            selectedCategories.includes("Todos") ? "text-primary-foreground" : "group-hover:text-secondary-foreground"
                          )}
                        >
                          Todos
                        </Label>
                      </div>
                      {categorias.map((categoria) => (
                        <div 
                          key={categoria.id} 
                          className={cn(
                            "flex items-center space-x-2 p-2 rounded-md transition-colors cursor-pointer group",
                            selectedCategories.includes(categoria.nombre) ? "bg-primary" : "hover:bg-secondary"
                          )}
                        >
                          <Checkbox 
                            id={`cat-${categoria.id}`} 
                            checked={selectedCategories.includes(categoria.nombre)}
                            onCheckedChange={() => toggleCategory(categoria.nombre)}
                            className={cn(
                              "border-primary",
                              selectedCategories.includes(categoria.nombre) 
                                ? "border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary"
                                : "group-hover:border-foreground"
                            )}
                          />
                          <Label 
                            htmlFor={`cat-${categoria.id}`} 
                            className={cn(
                              "text-sm font-medium leading-none cursor-pointer w-full",
                              selectedCategories.includes(categoria.nombre) ? "text-primary-foreground" : "group-hover:text-secondary-foreground"
                            )}
                          >
                            {categoria.nombre}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="tallas" className="border-none">
                  <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Tallas</AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {availableSizes.map((size) => (
                        <button type="button" aria-pressed={selectedSizes.includes(size)} key={size}
                          className={cn(
                            "flex items-center justify-center min-w-10 px-2 h-10 rounded-md border cursor-pointer transition-all",
                            selectedSizes.includes(size) 
                              ? "bg-black text-white border-black" 
                              : "bg-background hover:border-black"
                          )}
                          onClick={() => toggleSize(size)}
                        >
                          <span className="text-sm font-medium">{size}</span>
                        </button>
                      ))}
                      {availableSizes.length === 0 && (
                        <p className="text-sm text-muted-foreground">No hay tallas disponibles</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="colores" className="border-none">
                  <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Colores</AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {availableColors.map(({ code, name }) => (
                        <button type="button" aria-label={name} aria-pressed={selectedColors.includes(code)} key={code}
                          className={cn(
                            "w-8 h-8 rounded-full border cursor-pointer transition-all relative shadow-sm",
                            selectedColors.includes(code) 
                              ? "ring-2 ring-offset-2 ring-black" 
                              : "hover:scale-110"
                          )}
                          style={{ backgroundColor: code }}
                          onClick={() => toggleColor(code)}
                          title={name}
                        />
                      ))}
                      {availableColors.length === 0 && (
                        <p className="text-sm text-muted-foreground">No hay colores disponibles</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="precio" className="border-none">
                  <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Rangos de precio</AccordionTrigger>
                  <AccordionContent>
                    <div className="pt-6 px-2 pb-2">
                      {maxPrice > minPrice ? (
                        <Slider
                          defaultValue={[minPrice, maxPrice]}
                          value={priceRange}
                          min={minPrice}
                          max={maxPrice}
                          step={1}
                          onValueChange={(value) => setPriceRange(value as [number, number])}
                          className="mb-4"
                        />
                      ) : (
                        <div className="mb-4 h-1.5 w-full bg-muted rounded-full" />
                      )}
                      <div className="flex items-center justify-center text-sm text-muted-foreground">
                        <span>{formatCurrency(priceRange[0])}</span>
                        <span className="mx-2">-</span>
                        <span>{formatCurrency(priceRange[1])}</span>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 py-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl font-bold">
                  {selectedCategories.includes("Todos") 
                    ? "Todos los Productos" 
                    : selectedCategories.length === 1 
                      ? selectedCategories[0] 
                      : `${selectedCategories.length} Categorías`}
                  <span className="ml-2 text-muted-foreground text-lg font-normal">({allProducts.length})</span>
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="lg:hidden">
                      <SlidersHorizontal className="mr-2 h-4 w-4" />
                      Filtros
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[300px] sm:w-[400px] overflow-y-auto">
                    <div className="py-4">
                      <h2 className="font-display text-xl font-bold mb-6">Filtros</h2>
                      <Accordion type="multiple" defaultValue={["categorias", "tallas", "colores", "tecnologia", "precio"]} className="w-full">
                        <AccordionItem value="tecnologia" className="border-none">
                          <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Tecnología</AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-2 pt-1">
                              <div 
                                className={cn(
                                  "flex items-center space-x-2 p-2 rounded-md transition-colors cursor-pointer group",
                                  cameraOnly ? "bg-primary" : "hover:bg-secondary"
                                )}
                              >
                                <Checkbox 
                                  id="mobile-ar-filter" 
                                  checked={cameraOnly}
                                  onCheckedChange={(checked) => setCameraOnly(checked as boolean)}
                                  className={cn(
                                    "border-primary",
                                    cameraOnly
                                      ? "border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary"
                                      : "group-hover:border-foreground"
                                  )}
                                />
                                <Label 
                                  htmlFor="mobile-ar-filter" 
                                  className={cn(
                                    "text-sm font-medium leading-none cursor-pointer w-full",
                                    cameraOnly ? "text-primary-foreground" : "group-hover:text-secondary-foreground"
                                  )}
                                >
                                  Con probador virtual
                                </Label>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="categorias" className="border-none">
                          <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Categoría</AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-2 pt-1">
                              <div className="flex items-center space-x-2">
                                <Checkbox 
                                  id="mobile-cat-all" 
                                  checked={selectedCategories.includes("Todos")}
                                  onCheckedChange={() => toggleCategory("Todos")}
                                />
                                <Label htmlFor="mobile-cat-all" className="text-sm font-medium leading-none cursor-pointer">Todos</Label>
                              </div>
                              {categorias.map((categoria) => (
                                <div key={categoria.id} className="flex items-center space-x-2">
                                  <Checkbox 
                                    id={`mobile-cat-${categoria.id}`} 
                                    checked={selectedCategories.includes(categoria.nombre)}
                                    onCheckedChange={() => toggleCategory(categoria.nombre)}
                                  />
                                  <Label htmlFor={`mobile-cat-${categoria.id}`} className="text-sm font-medium leading-none cursor-pointer">{categoria.nombre}</Label>
                                </div>
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="tallas" className="border-none">
                          <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Tallas</AccordionTrigger>
                          <AccordionContent>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {availableSizes.map((size) => (
                                <button type="button" aria-pressed={selectedSizes.includes(size)} key={size}
                                  className={cn(
                                    "flex items-center justify-center min-w-10 px-2 h-10 rounded-md border cursor-pointer transition-all",
                                    selectedSizes.includes(size) 
                                      ? "bg-black text-white border-black" 
                                      : "bg-background hover:border-black"
                                  )}
                                  onClick={() => toggleSize(size)}
                                >
                                  <span className="text-sm font-medium">{size}</span>
                                </button>
                              ))}
                              {availableSizes.length === 0 && (
                                <p className="text-sm text-muted-foreground">No hay tallas disponibles</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="colores" className="border-none">
                          <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Colores</AccordionTrigger>
                          <AccordionContent>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {availableColors.map(({ code, name }) => (
                                <button type="button" aria-label={name} aria-pressed={selectedColors.includes(code)} key={code}
                                  className={cn(
                                    "w-8 h-8 rounded-full border cursor-pointer transition-all relative shadow-sm",
                                    selectedColors.includes(code) 
                                      ? "ring-2 ring-offset-2 ring-black" 
                                      : "hover:scale-110"
                                  )}
                                  style={{ backgroundColor: code }}
                                  onClick={() => toggleColor(code)}
                                  title={name}
                                />
                              ))}
                              {availableColors.length === 0 && (
                                <p className="text-sm text-muted-foreground">No hay colores disponibles</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="precio" className="border-none">
                          <AccordionTrigger className="text-base font-semibold hover:no-underline py-3">Rangos de precio</AccordionTrigger>
                          <AccordionContent>
                            <div className="pt-6 px-2 pb-2">
                              {maxPrice > minPrice ? (
                                <Slider
                                  defaultValue={[minPrice, maxPrice]}
                                  value={priceRange}
                                  min={minPrice}
                                  max={maxPrice}
                                  step={1}
                                  onValueChange={(value) => setPriceRange(value as [number, number])}
                                  className="mb-4"
                                />
                              ) : (
                                <div className="mb-4 h-1.5 w-full bg-muted rounded-full" />
                              )}
                              <div className="flex items-center justify-center text-sm text-muted-foreground">
                                <span>{formatCurrency(priceRange[0])}</span>
                                <span className="mx-2">-</span>
                                <span>{formatCurrency(priceRange[1])}</span>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </div>
                  </SheetContent>
                </Sheet>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="hidden md:flex text-sm font-medium"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  {showFilters ? "Ocultar filtros" : "Mostrar filtros"}
                  <SlidersHorizontal className="ml-2 h-4 w-4" />
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-sm font-medium">
                      Ordenar por
                      <ChevronDown className="ml-2 h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setSortBy("destacados")}>Destacados</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortBy("precio-asc")}>Precio: Menor a Mayor</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortBy("precio-desc")}>Precio: Mayor a Menor</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortBy("nuevo")}>Lo más nuevo</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Cargando productos">
                {[0, 1, 2, 3].map(i => <div key={i} aria-hidden className="aspect-[4/5] rounded-xl bg-muted motion-safe:animate-pulse" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {allProducts.map((producto) => {
                  const camera = wearableUrl(producto.metadata, producto.sku)
                  return <article className="piece-wrapper" key={producto.id}>
                  <Link
                    href={publicPath(producto.id)}
                    className="group block min-w-0 h-full"
                    onMouseEnter={() => setHoveredCard(producto.id)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    <div
                      className="catalog-piece h-full flex flex-col">
                      <div className="sku-visual relative overflow-hidden bg-accent aspect-[4/5]">
                        <ProductPhoto photos={catalogPhotos(producto.sku ?? producto.id, producto.metadata, true)} name={producto.nombre} sizes="(min-width: 1024px) 24vw, 48vw" />
                        


                        <div className="absolute top-2 left-2 flex flex-col gap-1">
                          {isSeedProduct(producto.sku) && <Badge variant="secondary" className="text-xs">Demostración</Badge>}
                          {producto.metadata?.studio && <Badge variant="secondary" className="text-xs">Colección digital</Badge>}
                          {producto.destacado && (
                            <Badge className="bg-primary text-primary-foreground border-0 shadow-lg text-[10px] md:text-xs">
                              Destacado
                            </Badge>
                          )}
                          {producto.nuevo && !producto.destacado && (
                            <Badge className="bg-primary text-primary-foreground border-0 shadow-lg text-[10px] md:text-xs">
                              Nuevo
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 flex flex-col flex-1">
                        <div className="mb-2">
                          <Badge variant="secondary" className="text-[10px] px-2 py-0.5 h-5">
                            {department(producto.categorias?.nombre)}
                          </Badge>
                        </div>
                        
                        <h3 className="font-display text-lg font-bold text-foreground mb-1 break-words leading-snug group-hover:underline underline-offset-4">
                          {producto.nombre}
                        </h3>
                        
                        <div className={producto.colores?.length ? "min-h-6 mb-2 flex flex-wrap items-center gap-1.5" : "mb-2"}>
                          {hoveredCard === producto.id && producto.colores && producto.colores.length > 0 ? (
                            producto.colores.map((colorStr, idx) => {
                              const parts = colorStr.split(":")
                              const code = parts.length > 1 ? parts[1] : parts[0]
                              return (
                                <div 
                                  key={idx} 
                                  className="h-4 w-4 rounded-full border border-border shadow-sm" 
                                  style={{ backgroundColor: code }} 
                                  title={code}
                                />
                              )
                            })
                          ) : null}
                        </div>
                        
                        <div className="mt-auto pt-3 border-t border-border flex flex-wrap gap-x-2 items-center justify-between">
                          <span className="font-display text-lg font-bold text-foreground">
                            {formatCurrency(producto.valor_unitario)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            <ArrowUpRight size={18} aria-hidden />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                  {camera && <LiveFitting src={camera} name={producto.nombre} label="Con cámara" />}
                  </article>
                })}
              </div>
            )}

            {!loading && loadError && <div role="alert" className="space-y-4 py-16 text-center">
              <p>No pudimos cargar el catálogo.</p><Button onClick={fetchData}>Volver a intentar</Button>
            </div>}
            {!loading && !loadError && allProducts.length === 0 && (
              <div className="text-center py-24">
                <h3 className="font-display text-2xl font-bold text-foreground mb-2">No se encontraron productos</h3>
                {cameraOnly ? <div className="space-y-4"><p>Esta selección todavía no tiene prendas preparadas para la cámara.</p><Button onClick={()=>setCameraOnly(false)}>Incluir piezas sin cámara</Button></div> : <p className="text-muted-foreground">Intenta ajustar los filtros de búsqueda</p>}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function esNuevo(created_at?: string) {
  if (!created_at) return false
  const created = new Date(created_at)
  const now = new Date()
  const diff = now.getTime() - created.getTime()
  const days = diff / (1000 * 60 * 60 * 24)
  return days <= 14
}

function formatCurrency(value: number | null | undefined) {
  if (value === null || value === undefined) return "--"
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value)
}
