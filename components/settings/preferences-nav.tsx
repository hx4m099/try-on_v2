"use client"

import { useEffect, useState } from "react"
import { Bell, Database, Palette, ScanLine, Shield, Truck, User } from "lucide-react"
import { Threads } from "@/components/operations/workspace"

const sections = [
  ["perfil", "Perfil", User],
  ["apariencia", "Apariencia", Palette],
  ["notificaciones", "Notificaciones", Bell],
  ["envios", "Envíos y devoluciones", Truck],
  ["camara", "Probador virtual", ScanLine],
  ["seguridad", "Seguridad", Shield],
  ["datos", "Salud de datos", Database],
] as const

export function PreferencesNav({ name, email }: { name: string; email: string }) {
  const [active, setActive] = useState("perfil")
  useEffect(() => {
    const nodes = sections.map(([id]) => document.getElementById(id)).filter((el) => el !== null)
    let frame = 0
    function sync() {
      frame = 0
      const last = nodes
        .filter((el) => el.getBoundingClientRect().top <= Math.max(112, window.innerHeight * 0.28))
        .pop()
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3
      setActive(bottom ? "datos" : (last?.id ?? "perfil"))
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    sync()
    window.addEventListener("scroll", scroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", scroll)
    }
  }, [])
  return (
    <aside className="preferences-nav">
      <div className="preferences-id">
        <Threads />
        <span>
          {(name || email)
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((n) => n[0])
            .join("")
            .toUpperCase()}
        </span>
        <div>
          <strong>{name || "Administrador"}</strong>
          <p>{email}</p>
        </div>
      </div>
      <nav aria-label="Preferencias de la cuenta">
        {sections.map(([id, text, Icon]) => (
          <a href={"#" + id} key={id} aria-current={active === id ? "location" : undefined}>
            <Icon size={17} strokeWidth={1.7} />
            {text}
          </a>
        ))}
      </nav>
    </aside>
  )
}
