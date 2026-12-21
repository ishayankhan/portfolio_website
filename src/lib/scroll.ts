import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Smooth scrolling (Lenis) driven by the GSAP ticker so ScrollTrigger stays in sync. */
export function initScroll() {
  if (reducedMotion()) return () => {}
  lenis = new Lenis({ lerp: 0.14 })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

export function scrollToTarget(target: string | number) {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.5 })
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target })
  } else {
    document.querySelector(target)?.scrollIntoView()
  }
}

export function setScrollLocked(locked: boolean) {
  if (lenis) locked ? lenis.stop() : lenis.start()
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}

/** Window pointer, shared by the WebGL scenes: x/y in -1..1, cx/cy in client pixels. */
export const pointer = { x: 0, y: 0, cx: -9999, cy: -9999 }
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
      pointer.cx = e.clientX
      pointer.cy = e.clientY
    },
    { passive: true },
  )
}
