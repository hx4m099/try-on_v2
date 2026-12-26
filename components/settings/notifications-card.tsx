"use client"

import { Bell } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { type SettingsFormState } from "./types"

interface NotificationsCardProps {
  form: SettingsFormState
  onChange: (updater: (current: SettingsFormState | null) => SettingsFormState | null) => void
}

export function NotificationsCard({ form, onChange }: NotificationsCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle>Notificaciones</CardTitle>
            <CardDescription>Elige las alertas que te interesan.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Alertas de stock crítico</p>
            <p className="text-sm text-muted-foreground">
              Cuando una bodega alcanza el mínimo configurado.
            </p>
          </div>
          <Switch
            aria-label="Alertas de stock crítico"
            checked={form.notifications.stockAlerts}
            onCheckedChange={(checked) =>
              onChange((current) =>
                current
                  ? {
                      ...current,
                      notifications: { ...current.notifications, stockAlerts: checked },
                    }
                  : current
              )
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Resumen semanal</p>
            <p className="text-sm text-muted-foreground">
              Incluye métricas clave de inventario y sesiones del probador virtual.
            </p>
          </div>
          <Switch
            aria-label="Resumen semanal"
            checked={form.notifications.weeklyReports}
            onCheckedChange={(checked) =>
              onChange((current) =>
                current
                  ? {
                      ...current,
                      notifications: { ...current.notifications, weeklyReports: checked },
                    }
                  : current
              )
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Nuevas pruebas virtuales</p>
            <p className="text-sm text-muted-foreground">
              Cuando un cliente usa el probador virtual.
            </p>
          </div>
          <Switch
            aria-label="Nuevas pruebas virtuales"
            checked={form.notifications.newTryons}
            onCheckedChange={(checked) =>
              onChange((current) =>
                current
                  ? {
                      ...current,
                      notifications: { ...current.notifications, newTryons: checked },
                    }
                  : current
              )
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}
