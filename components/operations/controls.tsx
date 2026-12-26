"use client"

import { Grid2X2, List, Search, X } from "lucide-react"
import { motion } from "framer-motion"
import { useId } from "react"
import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

export function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (query: string) => void
  label: string
}) {
  return (
    <div className="work-search">
      <Search size={17} aria-hidden />
      <input aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onClick={(e) => {
            e.currentTarget.parentElement?.querySelector("input")?.focus()
            onChange("")
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}

export function ViewSwitch({ grid, change }: { grid: boolean; change: (grid: boolean) => void }) {
  return (
    <div role="group" aria-label="Vista" className="work-switch">
      <button type="button" aria-label="Vista de cuadrícula" aria-pressed={grid} onClick={() => change(true)}>
        <Grid2X2 size={17} />
      </button>
      <button type="button" aria-label="Vista de lista" aria-pressed={!grid} onClick={() => change(false)}>
        <List size={19} />
      </button>
    </div>
  )
}

export function Choices({
  options,
  value,
  change,
  label,
}: {
  options: string[]
  value: string
  change: (key: string) => void
  label: string
}) {
  const id = useId()
  const reduced = useReducedMotion()
  return (
    <div role="group" className="work-choices" aria-label={label}>
      {options.map((key) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => change(key)}>
          {key === value && (
            <motion.span
              layoutId={id}
              transition={{ duration: reduced ? 0 : 0.28, ease: [0.2, 0.8, 0.25, 1] }}
            />
          )}
          {key}
        </button>
      ))}
    </div>
  )
}
