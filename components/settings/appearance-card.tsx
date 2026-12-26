"use client"

import { Check, Palette } from "lucide-react"
import { useTheme } from "next-themes"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { setMotionPreference } from "@/components/storefront/use-reduced-motion"
import { type SettingsFormState } from "./types"

interface AppearanceCardProps {
  form: SettingsFormState
  onChange: (updater: (current: SettingsFormState | null) => SettingsFormState | null) => void
}

export function AppearanceCard({ form, onChange }: AppearanceCardProps) {
  const { setTheme } = useTheme()

  const handleThemeChange = (value: "light" | "dark" | "system") => {
    setTheme(value)
    onChange((current) => {
      if (!current) return current
      return { ...current, appearance: { ...current.appearance, theme: value } }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Palette className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle>Apariencia</CardTitle>
            <CardDescription>Elige el tema y previsualiza el resultado al instante.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="theme-options" role="group" aria-label="Tema visual">
          {(["light", "dark", "system"] as const).map((key, i) => (
            <button
              type="button"
              key={key}
              aria-pressed={form.appearance.theme === key}
              onClick={() => handleThemeChange(key)}
            >
              <span className={"theme-preview " + key + "-sample"} aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span>
                {["Claro", "Oscuro", "Sistema"][i]} {form.appearance.theme === key && <Check size={16} />}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Animaciones</p>
            <p className="text-sm text-muted-foreground">
              Permite transiciones suaves en el panel y los listados.
            </p>
          </div>
          <Switch
            aria-label="Animaciones"
            checked={form.appearance.animations}
            onCheckedChange={(checked) => {
              setMotionPreference(checked)
              onChange((current) =>
                current
                  ? {
                      ...current,
                      appearance: { ...current.appearance, animations: checked },
                    }
                  : current,
              )
            }}
          />
        </div>
      </CardContent>
    </Card>
  )
}
