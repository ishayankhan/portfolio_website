import { useEffect, useRef } from 'react'
import { gsap } from '../lib/gsap'

/** Small lime dot that follows the pointer and swells over interactive things. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = dot.current
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' })
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' })
    let shown = false
    const move = (e: PointerEvent) => {
      x(e.clientX)
      y(e.clientY)
      if (!shown) {
        shown = true
        gsap.to(el, { opacity: 1, duration: 0.3 })
      }
    }
    const over = (e: PointerEvent) => {
      const hit = (e.target as Element | null)?.closest?.('a, button, [data-cursor]')
      gsap.to(el, { scale: hit ? 3.4 : 1, duration: 0.45, ease: 'expo.out', overwrite: 'auto' })
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
    }
  }, [])

  return (
    <div
      ref={dot}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] -ml-[5px] -mt-[5px] h-[10px] w-[10px] rounded-full bg-lime opacity-0"
    />
  )
}
