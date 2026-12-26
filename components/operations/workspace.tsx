import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowUpRight, type LucideIcon, ScanLine } from "lucide-react"
import { StatValue } from "@/components/storefront/stat-value"
import "./workspace.css"

export function Workspace({
  title,
  caption,
  actions,
  children,
  id,
}: {
  title: string
  caption: ReactNode
  actions?: ReactNode
  children: ReactNode
  id?: string
}) {
  return (
    <main className="workspace" id={id}>
      <div className="work-width">
        <header className="work-heading">
          <div>
            <p className="work-eyebrow">
              <ScanLine size={17} /> Administración
            </p>
            <h1>
              {title}
              <i aria-hidden>.</i>
            </h1>
            <div className="work-caption">{caption}</div>
          </div>
          {actions && <div className="work-actions">{actions}</div>}
        </header>
        {children}
      </div>
    </main>
  )
}

// Curvas de hilo, comunes al resumen de stock y al perfil.
export function Threads() {
  return (
    <svg className="work-threads" viewBox="0 0 400 185" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: 26 }, (_, i) => (
        <path
          key={i}
          d={`M-40 ${218 + i * 2} C140 ${120 + i * 6} 215 ${245 - i * 4} 310 ${107 + i * 4} S390 ${-40 + i * 5} 455 ${50 - i * 4}`}
        />
      ))}
    </svg>
  )
}

export function Metric({
  icon: Icon,
  label,
  value,
  note,
  href,
  currency,
  action,
  active,
  threads,
}: {
  icon: LucideIcon
  label: string
  value: number
  note?: ReactNode
  href?: string
  currency?: boolean
  action?: () => void
  active?: boolean
  threads?: boolean
}) {
  const content = (
    <>
      {(threads || currency) && <Threads />}
      <span className="work-label">
        <Icon size={18} strokeWidth={1.6} />
        {label}
        {href && <ArrowUpRight className="work-arrow" size={17} />}
      </span>
      <strong data-long={currency && value >= 10000000}>
        {currency && "$ "}
        <StatValue value={value} />
      </strong>
      {note && <span className="work-note">{note}</span>}
    </>
  )
  if (action)
    return (
      <button className="work-metric" type="button" aria-pressed={active} onClick={action}>
        {content}
      </button>
    )
  if (href?.startsWith("#"))
    return (
      <a className="work-metric" href={href}>
        {content}
      </a>
    )
  return href ? (
    <Link className="work-metric" href={href}>
      {content}
    </Link>
  ) : (
    <div className="work-metric">{content}</div>
  )
}

export function WorkspaceLoading({ label }: { label: string }) {
  return (
    <div role="status" className="work-loading">
      <span className="sr-only">{label}</span>
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}
