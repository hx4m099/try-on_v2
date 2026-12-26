"use client"

import { useEffect, useRef, useState } from "react"
import type { MotionValue } from "framer-motion"
import { compactFrame, decodeFrame } from "./orbit-images"
import { useReducedMotion } from "./use-reduced-motion"

type Props = {
  image: string
  alt: string
  frames?: string[]
  model?: string
  priority?: boolean
  onAngle?: (angle: number) => void
  progress?: MotionValue<number>
  initialAngle?: number
}

export function Product360({
  image,
  alt,
  frames,
  model,
  priority = false,
  onAngle,
  progress,
  initialAngle = 0,
}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const count = frames?.length || 360
  const poster = frames?.[Math.round((initialAngle * count) / 360)] ?? image
  useEffect(() => {
    const node = root.current,
      surface = canvas.current
    if (!node || !surface || (!model && !frames?.length)) return
    const ctx = model ? null : surface.getContext("2d")
    const small = matchMedia("(max-width:700px)").matches
    const start = (initialAngle * count) / 360
    surface.width = model ? (small ? 640 : 1000) : small ? 480 : 640
    surface.height = surface.width * 1.2
    let visible = false,
      live = true,
      current = start,
      target = start,
      offset = start,
      tick = 0,
      lastTime = 0,
      requested = -1,
      version = 0
    let drag: { x: number; start: number } | null = null
    let auto: ReturnType<typeof setInterval> | undefined
    let dispose: (() => void) | undefined, render: ((angle: number) => void) | undefined
    const wrap = (value: number) => ((value % count) + count) % count
    const path = (position: number) => compactFrame(frames![wrap(position)])
    const fail = () => {
      if (live) setFailed(true)
    }
    function paint(index: number) {
      const angle = Math.round((index * 360) / count)
      node!.dataset.painted = String(!!model || index !== start)
      surface!.dataset.frame = String(index)
      onAngle?.(angle)
      node!.setAttribute("aria-valuenow", String(angle))
    }
    const draw = (position: number) => {
      const index = wrap(position)
      if (index === requested) return
      if (model) {
        if (render) {
          requested = index
          render(index)
          paint(index)
        }
        return
      }
      if (!ctx) return
      requested = index
      const ticket = ++version
      const direction = target >= current ? 1 : -1
      decodeFrame(path(index))
        .then((bitmap) => {
          if (!live || !visible || ticket !== version) return
          ctx.clearRect(0, 0, surface.width, surface.height)
          ctx.drawImage(bitmap, 0, 0, surface.width, surface.height)
          paint(index)
          void decodeFrame(path(index + direction)).catch(() => {})
        })
        .catch(() => {
          if (live && ticket === version) requested = -1
        })
    }
    const animate = (now: number) => {
      tick = 0
      if (!visible || document.hidden) return
      const dt = Math.min(50, now - lastTime || 16)
      lastTime = now
      current += (target - current) * (reduced ? 1 : 1 - Math.exp(-dt / 60))
      if (Math.abs(target - current) < 0.025) current = target
      draw(Math.round(current))
      if (current !== target) tick = requestAnimationFrame(animate)
    }
    const schedule = () => {
      if (visible && !tick) tick = requestAnimationFrame(animate)
    }
    const scroll = (v: number) => {
      if (!reduced && !drag) {
        target = v * count + offset
        schedule()
      }
    }
    const off = progress?.on("change", scroll)
    let started = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      clearInterval(auto)
      if (!visible) {
        requested = -1
        return
      }
      if (model && !started) {
        started = true
        import("./accessory-stage")
          .then(({ accessoryStage }) => {
            if (live)
              dispose = accessoryStage(
                surface,
                model,
                (fn: (angle: number) => void) => {
                  render = fn
                  schedule()
                },
                fail,
              )
          })
          .catch(fail)
      }
      if (progress && !reduced) scroll(progress.get())
      schedule()
      if (!progress && !reduced && !small)
        auto = setInterval(() => {
          if (!drag && !document.hidden && document.activeElement !== node) {
            target += count / 36
            schedule()
          }
        }, 220)
    })
    observer.observe(node)
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      drag = { x: e.clientX, start: current }
      node.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      target = drag.start + ((drag.x - e.clientX) * count) / (small ? 280 : 400)
      schedule()
    }
    const align = () => {
      offset = target - (progress?.get() ?? 0) * count
      schedule()
    }
    const release = () => {
      if (drag) {
        target = Math.round(target)
        drag = null
        align()
      }
    }
    const key = (e: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
      e.preventDefault()
      target =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? count - 1
            : Math.round(target) + ((e.key === "ArrowRight" ? 1 : -1) * count) / 36
      align()
    }
    const resume = () => {
      if (!document.hidden) schedule()
    }
    node.addEventListener("pointerdown", down)
    node.addEventListener("pointermove", move)
    node.addEventListener("lostpointercapture", release)
    node.addEventListener("keydown", key)
    document.addEventListener("visibilitychange", resume)
    return () => {
      live = false
      off?.()
      dispose?.()
      observer.disconnect()
      cancelAnimationFrame(tick)
      clearInterval(auto)
      node.removeEventListener("pointerdown", down)
      node.removeEventListener("pointermove", move)
      node.removeEventListener("lostpointercapture", release)
      node.removeEventListener("keydown", key)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [frames, progress, reduced, onAngle, count, initialAngle, model])
  return (
    <div
      ref={root}
      className="hero-photo orbit-stage"
      data-interactive={!failed}
      role={failed ? "img" : "slider"}
      tabIndex={failed ? -1 : 0}
      aria-label={failed ? alt : alt + ". Arrastra o usa las flechas para girar."}
      aria-valuemin={0}
      aria-valuemax={360 - 360 / count}
      aria-valuenow={initialAngle}
    >
      <div className="orbit-plane">
        <picture>
          {frames && <source media="(max-width:700px)" srcSet={compactFrame(poster)} />}
          <img
            src={poster}
            alt=""
            width={1600}
            height={1920}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            draggable={false}
          />
        </picture>
        <canvas ref={canvas} aria-hidden />
      </div>
      {failed && (
        <p role="status" className="absolute bottom-0 inset-x-0 text-center text-sm">
          Vista fija · Giro no disponible
        </p>
      )}
    </div>
  )
}
