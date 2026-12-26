"use client"

import { useSyncExternalStore } from "react"

const query = "(prefers-reduced-motion: reduce)"
const eventName = "tryon:motion"
const preference = "tryon.animations"

function readPreference() {
  try {
    return localStorage.getItem(preference) === "off"
  } catch {
    return false
  }
}

function sync() {
  document.documentElement.toggleAttribute("data-quiet", readPreference())
}

export function setMotionPreference(enabled: boolean) {
  try {
    localStorage.setItem(preference, enabled ? "on" : "off")
  } catch {
    return
  }
  sync()
  window.dispatchEvent(new Event(eventName))
}

const subscribe = (callback: () => void) => {
  const media = window.matchMedia(query)
  sync()
  const onStorage = () => {
    sync()
    callback()
  }
  media.addEventListener("change", callback)
  window.addEventListener(eventName, callback)
  window.addEventListener("storage", onStorage)
  return () => {
    media.removeEventListener("change", callback)
    window.removeEventListener(eventName, callback)
    window.removeEventListener("storage", onStorage)
  }
}

function snapshot() {
  return window.matchMedia(query).matches || document.documentElement.hasAttribute("data-quiet")
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => false)
}
