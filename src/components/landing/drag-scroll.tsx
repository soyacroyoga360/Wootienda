"use client"

import { useEffect, useRef } from "react"

/** Píxeles que hay que mover para que sea arrastre y no un clic. */
const DRAG_THRESHOLD = 5

/**
 * Fila que se desplaza con el dedo (nativo) y también arrastrando con el mouse,
 * con un impulso corto al soltar. Si hubo arrastre, el clic no llega a los botones.
 */
export function DragScroll({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef({ down: false, moved: false, startX: 0, startScroll: 0, lastX: 0, lastT: 0, speed: 0, frame: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const d = drag.current
    const move = (e: PointerEvent) => {
      if (!d.down) return
      const dx = e.clientX - d.startX
      if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD) return
      d.moved = true
      el.style.cursor = "grabbing"
      el.scrollLeft = d.startScroll - dx
      const dt = e.timeStamp - d.lastT
      if (dt > 0) d.speed = (e.clientX - d.lastX) / dt
      d.lastX = e.clientX
      d.lastT = e.timeStamp
    }
    const up = (e: PointerEvent) => {
      if (!d.down) return
      d.down = false
      el.style.cursor = ""
      // Si se quedó quieto antes de soltar, no hay impulso.
      if (!d.moved || e.timeStamp - d.lastT > 80 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
      let speed = d.speed
      let last = performance.now()
      const glide = (now: number) => {
        const dt = Math.min(now - last, 32)
        last = now
        el.scrollLeft -= speed * dt
        speed *= Math.exp(-dt / 180)
        if (Math.abs(speed) > 0.03) d.frame = requestAnimationFrame(glide)
      }
      d.frame = requestAnimationFrame(glide)
    }
    // En window, para seguir el arrastre aunque el mouse salga de la fila.
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => {
      cancelAnimationFrame(d.frame)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [])

  return (
    <div
      ref={ref}
      className={`overflow-x-auto select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      onPointerDown={(e) => {
        const d = drag.current
        cancelAnimationFrame(d.frame)
        d.moved = false
        if (e.pointerType !== "mouse" || e.button !== 0) return
        Object.assign(d, { down: true, startX: e.clientX, startScroll: e.currentTarget.scrollLeft, lastX: e.clientX, lastT: e.timeStamp, speed: 0 })
      }}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // detail 0 = teclado: Enter siempre selecciona.
        if (!drag.current.moved || e.detail === 0) return
        drag.current.moved = false
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {children}
    </div>
  )
}
