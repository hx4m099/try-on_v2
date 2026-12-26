import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Warehouse, ArrowUpRight } from "lucide-react"
import { Workspace } from "@/components/operations/workspace"
import { PiecePhoto } from "@/components/operations/piece-photo"
import { getAuthenticatedUser } from "@/lib/auth/session"
import { redirect } from "next/navigation"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import "../categories.css"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Category = {
  id: string
  nombre: string
  descripcion: string | null
  estado: "activa" | "inactiva"
  icon: string | null
  productCount: number
}

type Product = {
  id: string
  nombre: string
  descripcion: string | null
  sku: string | null
  image?: string
  valor_unitario: number | null
  estado: string
  inventario_items: Array<{ cantidad: number | null }>
}

const formatCurrency = (value: number | null) => {
  if (value === null || value === undefined) return "—"
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value)
}

const getTotalStock = (items: Product["inventario_items"]) =>
  items.reduce((total, item) => total + (item.cantidad ?? 0), 0)

type PageParams = {
  params: Promise<{ id: string }>
}

export default async function CategoriaDetallePage({ params }: PageParams) {
  const user = await getAuthenticatedUser()
  if (user?.role !== "admin") redirect("/")
  const { id } = await params
  const supabase = getSupabaseAdminClient()

  // Fetch category directly from Supabase
  const { data: categoryData, error: categoryError } = await supabase
    .from("categorias")
    .select(
      `
      id,
      nombre,
      descripcion,
      estado,
      icon,
      prendas:prendas ( id )
    `,
    )
    .eq("id", id)
    .maybeSingle()

  if (categoryError || !categoryData) {
    console.error("No se pudo cargar la categoría", categoryError)
    return notFound()
  }

  const category: Category = {
    id: categoryData.id,
    nombre: categoryData.nombre,
    descripcion: categoryData.descripcion,
    estado: categoryData.estado,
    icon: categoryData.icon,
    productCount: Array.isArray(categoryData.prendas) ? categoryData.prendas.length : 0,
  }

  // Fetch products for this category
  const { data: productsData, error: productsError } = await supabase
    .from("prendas")
    .select(
      `
      id, nombre, descripcion, sku, valor_unitario, estado, metadata,
      inventario_items ( cantidad )
    `,
    )
    .eq("categoria_id", id)
    .order("nombre")

  if (productsError) {
    console.error("No se pudieron cargar los productos", productsError)
  }

  const products: Product[] = (productsData ?? []).map((p: any) => ({
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    sku: p.sku,
    image: p.metadata?.image_url,
    valor_unitario: p.valor_unitario,
    estado: p.estado,
    inventario_items: p.inventario_items ?? [],
  }))

  return (
    <Workspace
      title={category.nombre}
      caption={[
        category.estado === "activa" ? "Activa" : "Inactiva",
        category.descripcion,
        products.length + " productos",
      ]
        .filter(Boolean)
        .join(" · ")}
      actions={
        <>
          <Link href="/categorias" className="work-button work-secondary">
            <ArrowLeft size={16} />
            Categorías
          </Link>
          <Link href={`/inventario?categoria=${id}`} className="work-button">
            <Warehouse size={16} />
            Gestionar inventario
          </Link>
        </>
      }
    >
      <div className="category-tiles work-stagger">
        {products.map((p) => (
          <article className="category-tile" key={p.id}>
            <Link href={`/productos/${p.id}`}>
              <div className="category-art">
                <PiecePhoto sku={p.sku} image={p.image} large />
              </div>
              <div className="category-info">
                <span className="work-tag" data-off={p.estado !== "disponible"}>
                  {p.estado} · {getTotalStock(p.inventario_items)} uds.
                </span>
                <h2>{p.nombre}</h2>
                <p className="work-sub">{p.sku}</p>
                {p.descripcion && <p className="work-sub line-clamp-2">{p.descripcion}</p>}
                <p className="category-count">
                  {formatCurrency(p.valor_unitario)}
                  <ArrowUpRight className="work-arrow" size={18} />
                </p>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {!products.length && (
        <p className="work-empty">
          {productsError ? "No pudimos cargar los productos." : "Aún no hay productos en esta categoría."}
        </p>
      )}
    </Workspace>
  )
}
