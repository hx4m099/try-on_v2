"use client"
import { Manage } from "@/components/shop/manage"

import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Workspace, WorkspaceLoading } from "@/components/operations/workspace"
import { PreferencesNav } from "@/components/settings/preferences-nav"
import { useTheme } from "next-themes"
import { ArrowUpRight, Check, ScanLine } from "lucide-react"
import { setMotionPreference } from "@/components/storefront/use-reduced-motion"
import "./preferences.css"
import { Spinner } from "@/components/ui/spinner"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/api-client"
import type { SettingsMetrics, SettingsResponseData } from "@/lib/types/settings"

import { ProfileCard } from "@/components/settings/profile-card"
import { NotificationsCard } from "@/components/settings/notifications-card"
import { AppearanceCard } from "@/components/settings/appearance-card"
import Link from "next/link"
import { SecurityCard } from "@/components/settings/security-card"
import { MetricsCard } from "@/components/settings/metrics-card"
import { type SettingsFormState, type PasswordFormState } from "@/components/settings/types"

export default function ConfiguracionPage() {
  const { toast } = useToast()

  const [form, setForm] = useState<SettingsFormState | null>(null)
  const [saved, setSaved] = useState<SettingsFormState | null>(null)
  const { setTheme } = useTheme()
  const preview = useRef<SettingsFormState["appearance"] | null>(null)
  useEffect(() => {
    preview.current =
      saved &&
      form &&
      (saved.appearance.theme !== form.appearance.theme ||
        saved.appearance.animations !== form.appearance.animations)
        ? saved.appearance
        : null
  }, [saved, form])

  // La vista previa no debe sobrescribir las preferencias al salir sin guardar.
  useEffect(
    () => () => {
      if (!preview.current) return
      setTheme(preview.current.theme)
      setMotionPreference(preview.current.animations)
    },
    [setTheme],
  )

  const dirty = JSON.stringify(saved) !== JSON.stringify(form)
  const [metrics, setMetrics] = useState<SettingsMetrics | null>(null)
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const mapResponseToState = useCallback((data: SettingsResponseData) => {
    const mapped = {
      displayName: data.profile.displayName ?? "",
      phone: data.profile.phone ?? "",
      company: data.profile.company ?? "",
      notifications: data.preferences.notifications,
      appearance: data.preferences.appearance,
      security: data.preferences.security,
    }
    setForm(mapped)
    setSaved(mapped)
    setMotionPreference(mapped.appearance.animations)
    setEmail(data.profile.email)
    setMetrics(data.metrics)
  }, [])

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const response = await apiFetch<{ data: SettingsResponseData }>("/api/settings")
      mapResponseToState(response.data)
    } catch (error) {
      const message = error instanceof Error ? error.message : "No pudimos cargar la configuración"
      setLoadError(message)
    } finally {
      setLoading(false)
    }
  }, [mapResponseToState])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    try {
      const trimmedPhone = form.phone.trim()
      const trimmedCompany = form.company.trim()

      const payload = {
        displayName: form.displayName.trim(),
        phone: trimmedPhone,
        company: trimmedCompany,
        notifications: form.notifications,
        appearance: form.appearance,
        security: form.security,
      }

      const response = await apiFetch<{ data: SettingsResponseData }>("/api/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      })

      mapResponseToState(response.data)
      toast({ title: "Configuración guardada", description: "Actualizamos tus preferencias con éxito." })
    } catch (error) {
      const message = error instanceof Error ? error.message : "No pudimos guardar la configuración"
      toast({
        title: "Error al guardar",
        description: message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (passwordForm: PasswordFormState) => {
    if (!passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({
        title: "Completa la información",
        description: "Ingresa y confirma la nueva contraseña",
        variant: "destructive",
      })
      return
    }

    await apiFetch("/api/settings/password", {
      method: "POST",
      body: JSON.stringify(passwordForm),
    })

    toast({ title: "Contraseña actualizada" })
  }

  const discard = () => {
    if (!saved) return
    setTheme(saved.appearance.theme)
    setMotionPreference(saved.appearance.animations)
    setForm(saved)
  }
  return (
    <Workspace
      title="Configuración"
      caption="Tu cuenta, la experiencia de compra y las preferencias del equipo."
    >
      {loading && <WorkspaceLoading label="Cargando preferencias" />}
      {loadError && (
        <div role="alert" className="work-sheet work-empty">
          {loadError}
          <button onClick={fetchSettings}>Reintentar</button>
        </div>
      )}
      {form && (
        <div className="preferences-layout">
          <PreferencesNav name={form.displayName} email={email} />
          <div className="preferences-body work-stagger">
            <section id="perfil">
              <ProfileCard form={form} email={email} onChange={setForm} />
            </section>
            <section id="apariencia">
              <AppearanceCard form={form} onChange={setForm} />
            </section>
            <section id="notificaciones">
              <NotificationsCard form={form} onChange={setForm} />
            </section>
            <section id="envios">
              <Manage mode="settings" />
            </section>
            <section id="camara" className="work-sheet work-row">
              <div>
                <h2 className="work-title flex items-center gap-2">
                  <ScanLine size={21} />
                  Probador virtual
                </h2>
                <p className="work-sub">Vincula el archivo GLB de cada pieza desde Inventario.</p>
              </div>
              <Link href="/inventario" className="work-button work-secondary">
                Ir al inventario <ArrowUpRight size={16} />
              </Link>
            </section>
            <section id="seguridad">
              <SecurityCard form={form} onChange={setForm} onPasswordSubmit={handlePasswordSubmit} />
            </section>
            <section id="datos">{metrics && <MetricsCard metrics={metrics} />}</section>
            {dirty && (
              <div className="preferences-save">
                <span role="status">{saving ? "Guardando…" : "Cambios sin guardar"}</span>
                <button disabled={saving} onClick={discard}>
                  Descartar
                </button>
                <Button className="work-button" onClick={handleSave} disabled={saving}>
                  {saving ? <Spinner /> : <Check />}Guardar cambios
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </Workspace>
  )
}
